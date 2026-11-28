(function () {
  // Commands shown in the list, in order. Each needs a matching <template id="out-NAME">,
  // except "help", which is generated.
  var COMMANDS = [
    { name: 'about',      desc: 'Who I am and what I do' },
    { name: 'projects',       desc: 'Selected projects' },
    // { name: 'work', desc: 'Where I have worked and studied' },
    // { name: 'skills',     desc: 'Languages, tools and focus areas' },
    // { name: 'now',        desc: 'What I am working on right now' },
    { name: 'contact',    desc: 'How to reach me' },
    // { name: 'linkedin',   desc: 'Find me on LinkedIn' },
    // { name: 'github',     desc: 'See my code on GitHub' },
    { name: 'cv',         desc: 'Download my CV' },
    { name: 'help',       desc: 'Show all available commands' }
  ];
  var ALIASES = { ls: 'help', '?': 'help', portfolio: 'projects', resume: 'cv', email: 'contact', whoami: 'about', cls: 'clear' };
  var ALL_NAMES = COMMANDS.map(function (c) { return c.name; }).concat(['clear']);

  var output = document.getElementById('output');
  var input = document.getElementById('input');
  var suggestion = document.getElementById('suggestion');
  var past = [];
  var cursor = -1;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function commandList() {
    var frag = document.createDocumentFragment();
    COMMANDS.forEach(function (c) {
      var b = el('button', 'cmdrow');
      b.type = 'button';
      b.appendChild(el('span'));
      b.appendChild(el('span', 'name', c.name));
      b.appendChild(el('span', 'desc', c.desc));
      b.addEventListener('click', function () { run(c.name); });
      frag.appendChild(b);
    });
    return frag;
  }

  function helpOutput() {
    var frag = document.createDocumentFragment();
    frag.appendChild(el('div', 'ln strong', 'COMMANDS'));
    frag.appendChild(commandList());
    var clear = el('div', 'kv');
    clear.appendChild(el('span'));
    clear.appendChild(el('span', 'cmd', 'clear'));
    clear.appendChild(el('span', 'dim', 'Clear the screen'));
    frag.appendChild(clear);
    frag.appendChild(el('div', 'blank'));
    frag.appendChild(el('p', 'ln dim', 'Tip: ↑ ↓ for history, Tab or → to complete.'));
    return frag;
  }

  function notFound(raw) {
    var frag = document.createDocumentFragment();
    frag.appendChild(el('p', 'ln', 'Command not found: ' + raw));
    var p = el('p', 'ln dim', 'Type ');
    p.appendChild(el('span', 'cmd', 'help'));
    p.appendChild(document.createTextNode(' to see all commands.'));
    frag.appendChild(p);
    return frag;
  }

  function clearScreen() {
    // Keep the intro header, remove everything printed after it.
    Array.prototype.slice.call(output.querySelectorAll('.block')).forEach(function (b) { b.remove(); });
  }

  function run(raw) {
    var text = (raw || '').trim();
    if (text) past.push(text);
    cursor = -1;
    input.value = '';
    updateSuggestion();

    var name = text.toLowerCase().split(/\s+/)[0] || '';
    name = ALIASES[name] || name;

    if (name === 'clear') { clearScreen(); window.scrollTo(0, 0); return; }

    var block = el('section', 'block');
    var echo = el('div', 'ln');
    var sym = el('span', null, '❯');
    sym.style.fontWeight = '600';
    echo.appendChild(sym);
    echo.appendChild(document.createTextNode(' '));
    echo.appendChild(el('span', 'cmd', text));
    block.appendChild(echo);

    if (name === 'help') {
      block.appendChild(helpOutput());
    } else if (name) {
      var tpl = document.getElementById('out-' + name);
      block.appendChild(tpl ? tpl.content.cloneNode(true) : notFound(text));
    }

    output.appendChild(block);
    window.scrollTo(0, document.documentElement.scrollHeight);
    input.focus({ preventScroll: true });
  }

  function completion() {
    var v = input.value.trim().toLowerCase();
    if (!v) return null;
    var hits = ALL_NAMES.filter(function (n) { return n.indexOf(v) === 0; });
    return hits.length === 1 && hits[0] !== v ? hits[0] : null;
  }

  function updateSuggestion() {
    var c = completion();
    suggestion.textContent = c ? input.value + c.slice(input.value.trim().length) : '';
  }

  input.addEventListener('input', updateSuggestion);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      run(input.value);
    } else if (e.key === 'ArrowUp') {
      if (!past.length) return;
      e.preventDefault();
      cursor = cursor < 0 ? past.length - 1 : Math.max(0, cursor - 1);
      input.value = past[cursor];
      updateSuggestion();
    } else if (e.key === 'ArrowDown') {
      if (cursor < 0) return;
      e.preventDefault();
      cursor += 1;
      input.value = cursor >= past.length ? '' : past[cursor];
      if (cursor >= past.length) cursor = -1;
      updateSuggestion();
    } else if (e.key === 'Tab' || (e.key === 'ArrowRight' && input.selectionStart === input.value.length)) {
      var c = completion();
      if (c) { e.preventDefault(); input.value = c; updateSuggestion(); }
      else if (e.key === 'Tab' && input.value) { e.preventDefault(); }
    } else if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      clearScreen();
    }
  });

  // Clicking empty space focuses the prompt, like a real terminal (but not when selecting text).
  document.addEventListener('click', function (e) {
    if (e.target.closest('a, button, input')) return;
    if (window.getSelection && String(window.getSelection())) return;
    input.focus({ preventScroll: true });
  });

  document.getElementById('intro-commands').appendChild(commandList());
  typeIntro();
  loadCitations();

  // Live citation counts. Put <span data-cite-doi="THE-DOI">27</span> anywhere in index.html
  // (also inside a <template>). On page load the count is fetched from OpenAlex and replaces
  // the number in the HTML, which is only shown if the request fails.
  function loadCitations() {
    function targets() {
      var found = Array.prototype.slice.call(document.querySelectorAll('[data-cite-doi]'));
      Array.prototype.forEach.call(document.querySelectorAll('template'), function (t) {
        found = found.concat(Array.prototype.slice.call(t.content.querySelectorAll('[data-cite-doi]')));
      });
      return found;
    }

    var dois = [];
    targets().forEach(function (e) {
      var doi = e.getAttribute('data-cite-doi');
      if (dois.indexOf(doi) < 0) dois.push(doi);
    });

    dois.forEach(function (doi) {
      fetch('https://api.openalex.org/works/doi:' + doi + '?select=cited_by_count')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          var live = data && data.cited_by_count;
          if (typeof live !== 'number') return;
          // Update the templates (for future output) and any copies already on screen.
          targets().forEach(function (e) {
            if (e.getAttribute('data-cite-doi') === doi) e.textContent = String(live);
          });
        })
        .catch(function () { /* offline or blocked: keep the number from the HTML */ });
    });
  }

  // Types out the intro when the page loads. Command output after that appears instantly.
  // Any key press or click skips to the end.
  function typeIntro() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var CHAR_MS = 35;  // delay per typed character
    var LINE_MS = 70;  // delay between lines; command rows appear whole, one per line

    var inputLine = document.getElementById('input-line');
    var caret = el('span', 'caret');
    var steps = [];
    var current = null;
    var timer;
    var done = false;

    // Hide every line of the intro. The command list counts as one line per command.
    Array.prototype.forEach.call(output.children, function (node) {
      var lines = node.id === 'intro-commands' ? Array.prototype.slice.call(node.children) : [node];
      lines.forEach(function (line) { line.classList.add('typing-hidden'); steps.push(line); });
    });
    inputLine.classList.add('typing-wait');
    output.setAttribute('aria-busy', 'true'); // stop screen readers announcing every letter

    var i = 0;
    function nextLine() {
      if (i >= steps.length) return finish();
      var line = steps[i++];
      line.classList.remove('typing-hidden');
      if (line.classList.contains('cmdrow') || !line.textContent.trim()) {
        timer = setTimeout(nextLine, LINE_MS);
        return;
      }
      // Empty the line's text, then type it back one character at a time.
      var nodes = [], texts = [];
      var walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        nodes.push(walker.currentNode);
        texts.push(walker.currentNode.nodeValue);
        walker.currentNode.nodeValue = '';
      }
      current = { nodes: nodes, texts: texts };
      line.appendChild(caret);
      var n = 0, c = 0;
      (function tick() {
        if (n >= nodes.length) { current = null; timer = setTimeout(nextLine, LINE_MS); return; }
        if (c < texts[n].length) {
          nodes[n].nodeValue = texts[n].slice(0, ++c);
          timer = setTimeout(tick, CHAR_MS);
        } else {
          n++; c = 0; tick();
        }
      })();
    }

    function finish() {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (current) current.nodes.forEach(function (t, k) { t.nodeValue = current.texts[k]; });
      steps.forEach(function (line) { line.classList.remove('typing-hidden'); });
      caret.remove();
      inputLine.classList.remove('typing-wait');
      output.removeAttribute('aria-busy');
      document.removeEventListener('keydown', finish);
      document.removeEventListener('click', finish);
    }

    document.addEventListener('keydown', finish);
    document.addEventListener('click', finish);
    timer = setTimeout(nextLine, 300);
  }
})();
