
// Basic scientific calculator logic
// Non-editable display (no mobile keyboard)
(() => {
  const displayEl = document.getElementById('display');
  const historyEl = document.getElementById('history');
  const sciPanel = document.getElementById('scientific');
  const modeToggle = document.getElementById('modeToggle');
  const degRadToggle = document.getElementById('degRadToggle');
  const darkMode = document.getElementById('darkMode');

  let expression = '';        // current expression shown
  let lastAnswer = null;      // Ans memory
  let memory = 0;             // M memory
  let isScientific = true;
  let isDeg = true;           // degrees by default

  // initialize UI
  function updateDisplay(){
    displayEl.textContent = expression === '' ? '0' : expression;
  }
  function setHistory(text){
    historyEl.textContent = text || '';
  }

  // Dark mode persistence
  function applyTheme(isDark){
    if(isDark) document.documentElement.setAttribute('data-theme','dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('calc-dark', isDark ? '1' : '0');
  }
  darkMode.checked = localStorage.getItem('calc-dark') === '1';
  applyTheme(darkMode.checked);
  darkMode.addEventListener('change', e => applyTheme(e.target.checked));

  // Mode toggle
  function setScientific(on){
    isScientific = on;
    if(isScientific){
      sciPanel.classList.remove('hidden');
      modeToggle.textContent = 'Scientific';
      modeToggle.setAttribute('aria-pressed','true');
    } else {
      sciPanel.classList.add('hidden');
      modeToggle.textContent = 'Basic';
      modeToggle.setAttribute('aria-pressed','false');
    }
  }
  setScientific(true);
  modeToggle.addEventListener('click', () => setScientific(!isScientific));

  // deg/rad toggle
  function setDeg(on){
    isDeg = on;
    degRadToggle.textContent = isDeg ? 'DEG' : 'RAD';
    degRadToggle.setAttribute('aria-pressed', String(isDeg));
  }
  setDeg(true);
  degRadToggle.addEventListener('click', () => setDeg(!isDeg));

  // helpers
  function pushToken(token){
    // Avoid consecutive dots or operators mishaps
    expression += token;
    updateDisplay();
  }
  function clearAll(){ expression = ''; updateDisplay(); setHistory(''); }
  function deleteLast(){ expression = expression.slice(0,-1); updateDisplay(); }
  function percent(){
    try {
      // Evaluate current expression then divide by 100
      const val = evaluateExpression(expression || '0');
      expression = String(val / 100);
      updateDisplay();
    } catch {
      displayError();
    }
  }
  function insertAns(){
    if(lastAnswer !== null) expression += String(lastAnswer);
    updateDisplay();
  }

  function displayError(msg){
    displayEl.textContent = msg || 'Error';
    setTimeout(updateDisplay, 900);
  }

  // safe evaluation by mapping tokens to Math calls
  function evaluateExpression(expr){
    if(!expr) return 0;

    // Replace common unicode operators with JS ones
    expr = expr.replace(/×/g, '*').replace(/÷/g,'/').replace(/−/g,'-');

    // Replace percent sign if any (though percent button handles it)
    expr = expr.replace(/%/g, '/100');

    // Handle factorial (!) - convert n! to fact(n)
    expr = expr.replace(/(\d+(\.\d+)?)!/g, 'fact($1)');

    // Replace x^y or ^ with Math.pow
    // We'll convert a^b occurrences (naive but covers typical cases)
    expr = expr.replace(/([0-9\.\)\w]+)\^([0-9\.\(\)\w]+)/g, 'pow($1,$2)');

    // Function name mapping
    const replacements = {
      '\\bln\\(': 'Math.log(',
      '\\blog\\(': 'Math.log10(',
      '\\be\\^': 'Math.exp(', // e^x pattern replaced by exp(x) earlier via button
      '\\bsqrt\\(': 'Math.sqrt(',
      '\\bsin\\(': 'sinfunc(',
      '\\bcos\\(': 'cosfunc(',
      '\\btan\\(': 'tanfunc(',
      '\\basin\\(': 'Math.asin(',
      '\\bacos\\(': 'Math.acos(',
      '\\batan\\(': 'Math.atan(',
      '\\bpow\\(': 'Math.pow(',
      '\\bsqr\\(': 'Math.pow(',
      '\\binv\\(': '(',
    }
for(const k in replacements){
      expr = expr.replace(new RegExp(k,'g'), replacements[k]);
    }

    // Provide helper functions inside evaluator scope
    const sinfunc = v => Math.sin(isDeg ? v * Math.PI/180 : v);
    const cosfunc = v => Math.cos(isDeg ? v * Math.PI/180 : v);
    const tanfunc = v => Math.tan(isDeg ? v * Math.PI/180 : v);
    const fact = function(n){
      if(n < 0) throw 'Domain';
      if(Math.abs(n - Math.round(n)) > 1e-12) throw 'Non-integer';
      n = Math.round(n);
      let r=1;
      for(let i=2;i<=n;i++) r*=i;
      return r;
    };
    const pow = Math.pow;

    // Disallow letters except Math, pow, sinfunc, cosfunc, tanfunc, fact
    // We'll run the expression using Function with local bindings
    const safeFn = new Function('sinfunc','cosfunc','tanfunc','fact','Math','pow','return (' + expr + ')');
    const result = safeFn(sinfunc, cosfunc, tanfunc, fact, Math, pow);
    if(!isFinite(result)) throw 'Math Error';
    return result;
  }

  // Map button actions
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-value');
      const action = btn.getAttribute('data-action');

      if(v !== null){
        pushToken(v);
        return;
      }
      switch(action){
        case 'clear': clearAll(); break;
        case 'del': deleteLast(); break;
        case 'percent': percent(); break;
        case 'ans': insertAns(); break;
        case 'equals': doEquals(); break;
        case 'MC': memory = 0; break;
        case 'MR': expression += String(memory); updateDisplay(); break;
        case 'M+': try { memory += evaluateExpression(expression (lastAnswer )); } catch {displayError()}; break;
        case 'M-': try { memory -= evaluateExpression(expression (lastAnswer )); } catch {displayError()}; break;
        case 'factorial': pushToken('!'); break;
        case 'pow': pushToken('^'); break;
        case 'sqrt': pushToken('sqrt('); break;
        case 'sqr': pushToken('sqr('); break;
        case 'ln': pushToken('ln('); break;
        case 'log': pushToken('log('); break;
        case 'exp': pushToken('Math.exp('); break;
        case 'inv':
          // 1/x -> wrap current or push inv(
          try {
            if(expression) {
              const val = evaluateExpression(expression);
              expression = String(1/val);
              updateDisplay();
            } else {
              pushToken('(1/)');
            }
          } catch { displayError() }
          break;
        case 'sin': pushToken('sin('); break;
        case 'cos': pushToken('cos('); break;
        case 'tan': pushToken('tan('); break;
        case 'asin': pushToken('asin('); break;
        case 'acos': pushToken('acos('); break;
        case 'atan': pushToken('atan('); break;
        default: break;
      }
    });
  });

  // Evaluate equals
  function doEquals(){
    try {
      const val = evaluateExpression(expression);
      setHistory(expression + ' =');
      expression = String(val);
      lastAnswer = val;
      updateDisplay();
    } catch (e){
      displayError('Error');
      console.error(e);
    }
  }

  // Keyboard support (basic) but display is read-only so keyboard is optional
  window.addEventListener('keydown', (e) => {
    if(e.key >= '0' && e.key <= '9') pushToken(e.key);
    if(e.key === '.') pushToken('.');
    if(e.key === 'Backspace') deleteLast();
    if(e.key === 'Escape') clearAll();
    if(e.key === 'Enter' || e.key === '=') doEquals();
    if(['+','-','/','*','^'].includes(e.key)) pushToken(e.key);
  });

  // Prevent focus so mobile keyboard doesn't open
  displayEl.addEventListener('focus', e => e.preventDefault());

  // initial render
  updateDisplay();

  // Expose for debugging (optional)
  window._calc = {
    get expression(){return expression},
    set expression(v){expression = v; updateDisplay()},
    setDeg,
    setScientific,
    evaluateExpression
  };
})();
// Basic scientific calculator logic
// Non-editable display (no mobile keyboard)
(() => {
  const displayEl = document.getElementById('display');
  const historyEl = document.getElementById('history');
  const sciPanel = document.getElementById('scientific');
  const modeToggle = document.getElementById('modeToggle');
  const degRadToggle = document.getElementById('degRadToggle');
  const darkMode = document.getElementById('darkMode');

  let expression = '';        // current expression shown
  let lastAnswer = null;      // Ans memory
  let memory = 0;             // M memory
  let isScientific = true;
  let isDeg = true;           // degrees by default

  // initialize UI
  function updateDisplay(){
    displayEl.textContent = expression === '' ? '0' : expression;
  }
  function setHistory(text){
    historyEl.textContent = text || '';
  }

  // Dark mode persistence
  function applyTheme(isDark){
    if(isDark) document.documentElement.setAttribute('data-theme','dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('calc-dark', isDark ? '1' : '0');
  }
  darkMode.checked = localStorage.getItem('calc-dark') === '1';
  applyTheme(darkMode.checked);
  darkMode.addEventListener('change', e => applyTheme(e.target.checked));

  // Mode toggle
  function setScientific(on){
    isScientific = on;
    if(isScientific){
      sciPanel.classList.remove('hidden');
      modeToggle.textContent = 'Scientific';
      modeToggle.setAttribute('aria-pressed','true');
    } else {
      sciPanel.classList.add('hidden');
      modeToggle.textContent = 'Basic';
      modeToggle.setAttribute('aria-pressed','false');
    }
  }
  setScientific(true);
  modeToggle.addEventListener('click', () => setScientific(!isScientific));

  // deg/rad toggle
  function setDeg(on){
    isDeg = on;
    degRadToggle.textContent = isDeg ? 'DEG' : 'RAD';
    degRadToggle.setAttribute('aria-pressed', String(isDeg));
  }
  setDeg(true);
  degRadToggle.addEventListener('click', () => setDeg(!isDeg));

  // helpers
  function pushToken(token){
    // Avoid consecutive dots or operators mishaps (you can expand checks here)
    expression += token;
    updateDisplay();
  }
  function clearAll(){ expression = ''; updateDisplay(); setHistory(''); }
  function deleteLast(){ expression = expression.slice(0,-1); updateDisplay(); }
  function percent(){
    try {
      // Evaluate current expression then divide by 100
      const val = evaluateExpression(expression || '0');
      expression = String(val / 100);
      updateDisplay();
    } catch {
      displayError();
    }
  }
  function insertAns(){
    if(lastAnswer !== null) expression += String(lastAnswer);
    updateDisplay();
  }

  function displayError(msg){
    displayEl.textContent = msg || 'Error';
    setTimeout(updateDisplay, 900);
  }

  // safe evaluation by mapping tokens to Math calls
  function evaluateExpression(expr){
    if(!expr) return 0;

    // Replace common unicode operators with JS ones
    expr = expr.replace(/×/g, '*').replace(/÷/g,'/').replace(/−/g,'-');

    // Replace percent sign if any (though percent button handles it)
    expr = expr.replace(/%/g, '/100');

    // Handle factorial (!) - convert n! to fact(n)
    expr = expr.replace(/(\d+(\.\d+)?)!/g, 'fact($1)');

    // Replace x^y or ^ with Math.pow
    // We'll convert a^b occurrences (naive but covers typical cases)
    expr = expr.replace(/([0-9\.\)\w]+)\^([0-9\.\(\)\w]+)/g, 'pow($1,$2)');

    // Function name mapping
    const replacements = {
      '\\bln\\(': 'Math.log(',
      '\\blog\\(': 'Math.log10(',
      '\\be\\^': 'Math.exp(', // e^x pattern (if used)
      '\\bsqrt\\(': 'Math.sqrt(',
      '\\bsin\\(': 'sinfunc(',
      '\\bcos\\(': 'cosfunc(',
      '\\btan\\(': 'tanfunc(',
      '\\basin\\(': 'Math.asin(',

'\\bacos\\(': 'Math.acos(',
      '\\batan\\(': 'Math.atan(',
      '\\bpow\\(': 'Math.pow(',
      '\\bsqr\\(': 'Math.pow(',
      '\\binv\\(': '(',
    };
    for(const k in replacements){
      expr = expr.replace(new RegExp(k,'g'), replacements[k]);
    }
    // Provide helper functions inside evaluator scope
    const sinfunc = v => Math.sin(isDeg ? v * Math.PI/180 : v);
    const cosfunc = v => Math.cos(isDeg ? v * Math.PI/180 : v);
    const tanfunc = v => Math.tan(isDeg ? v * Math.PI/180 : v);
    const fact = function(n){
      if(n < 0) throw 'Domain';
      if(Math.abs(n - Math.round(n)) > 1e-12) throw 'Non-integer';
      n = Math.round(n);
      let r=1;
      for(let i=2;i<=n;i++) r*=i;
      return r;
    };
    const pow = Math.pow;

    // We'll run the expression using Function with local bindings
    const safeFn = new Function('sinfunc','cosfunc','tanfunc','fact','Math','pow','return (' + expr + ')');
    const result = safeFn(sinfunc, cosfunc, tanfunc, fact, Math, pow);
    if(!isFinite(result)) throw 'Math Error';
    return result;
  }

  // Map button actions
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = btn.getAttribute('data-value');
      const action = btn.getAttribute('data-action');

      if(v !== null){
        pushToken(v);
        return;
      }
      switch(action){
        case 'clear': clearAll(); break;
        case 'del': deleteLast(); break;
        case 'percent': percent(); break;
        case 'ans': insertAns(); break;
        case 'equals': doEquals(); break;
        case 'MC': memory = 0; break;
        case 'MR': expression += String(memory); updateDisplay(); break;
        case 'M+':
          try {
            memory += evaluateExpression(expression (lastAnswer ));
          } catch { displayError(); }
          break;
        case 'M-':
          try {
            memory -= evaluateExpression(expression (lastAnswer ));
          } catch { displayError(); }
          break;
        case 'factorial': pushToken('!'); break;
        case 'pow': pushToken('^'); break;
        case 'sqrt': pushToken('sqrt('); break;
        case 'sqr': pushToken('sqr('); break;
        case 'ln': pushToken('ln('); break;
        case 'log': pushToken('log('); break;
        case 'exp': pushToken('Math.exp('); break;
        case 'inv':
          // 1/x -> wrap current or push inv(
          try {
            if(expression) {
              const val = evaluateExpression(expression);
              expression = String(1/val);
              updateDisplay();
            } else {
              pushToken('(1/)');
            }
          } catch { displayError(); }
          break;
        case 'sin': pushToken('sin('); break;
        case 'cos': pushToken('cos('); break;
        case 'tan': pushToken('tan('); break;
        case 'asin': pushToken('asin('); break;
        case 'acos': pushToken('acos('); break;
        case 'atan': pushToken('atan('); break;
        default: break;
      }
    });
  });

  // Evaluate equals
  function doEquals(){
    try {
      const val = evaluateExpression(expression);
      setHistory(expression + ' =');
      expression = String(val);
      lastAnswer = val;
      updateDisplay();
    } catch (e){
      displayError('Error');
      console.error(e);
    }
  }

  // Keyboard support (basic) but display is read-only so keyboard is optional
  window.addEventListener('keydown', (e) => {
    if(e.key >= '0' && e.key <= '9') pushToken(e.key);
    if(e.key === '.') pushToken('.');
    if(e.key === 'Backspace') deleteLast();
    if(e.key === 'Escape') clearAll();
    if(e.key === 'Enter' || e.key === '=') doEquals();
    if(['+','-','/','*','^'].includes(e.key)) pushToken(e.key);
  });

  // Prevent focus so mobile keyboard doesn't open
  displayEl.addEventListener('focus', e => e.preventDefault());

  // initial render
  updateDisplay();

// Expose for debugging (optional)
  window._calc = {
    get expression(){return expression},
    set expression(v){expression = v; updateDisplay()},
    setDeg,
    setScientific,
    evaluateExpression
  };
})();