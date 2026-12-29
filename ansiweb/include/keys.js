// The same bitmap glyphs and palettes as the original F-key strip.
(function (editor) {
    function mount() {
        const strip = editor.keysetCanvas;
        if (!strip) return;
        const style = document.createElement('style');
        style.textContent = `
            .ansiweb .glyph-bar { display:inline-flex; gap:3px; align-items:center; flex-wrap:wrap; max-width:100% }
            .ansiweb .glyph-bar > * {
                font: bold 12px monospace; cursor:pointer; text-align:center;
                color:#c7dbe6; background:#20292f; border:1px solid #46555e;
                height:32px; padding:0 5px; touch-action:manipulation;
            }
            .ansiweb .glyph-bar .glyph-key {
                display:inline-flex; gap:4px; justify-content:center; align-items:center;
                min-width:34px; padding:0 3px; color:#8ba9b9;
            }
            .ansiweb .glyph-key canvas { image-rendering:pixelated; width:12px; height:24px }
            .ansiweb .glyph-bar > :hover, .ansiweb .glyph-bar > :focus-visible {
                border-color:#6ee5ff; color:#fff; background:#244560
            }
            .ansiweb .glyph-bar > :active, .ansiweb .glyph-mode[aria-pressed=true] {
                background:#62dcff; border-color:#62dcff; color:#101820
            }
            .ansiweb .glyph-mode[aria-pressed=true] ~ .glyph-key { color:#62dcff; border-color:#368da6 }
        `;
        document.head.append(style);
        const bar = document.createElement('section');
        bar.className = 'glyph-bar';
        bar.setAttribute('aria-label', 'Character palettes');
        strip.parentNode.classList.add('glyph-row');
        strip.replaceWith(bar);

        function button(className, label, action) {
            const node = document.createElement('button');
            node.className = className;
            node.type = 'button';
            node.textContent = label;
            node.addEventListener('click', event => {
                if (event.detail) node.blur();
                if (!editor.blockInput) action();
            });
            bar.append(node);
            return node;
        }

        const sets = editor.specialCharacterSets;
        const palette = document.createElement('select');
        palette.className = 'glyph-set';
        palette.setAttribute('aria-label', 'Character palette');
        palette.title = 'Choose a character palette';
        sets.forEach((_, i) => palette.add(new Option('set ' + (i + 1), i)));
        bar.append(palette);
        function choose(index) {
            editor.currentset = (index + sets.length) % sets.length;
            editor.redrawKeys();
        }
        palette.addEventListener('change', () => {
            if (!editor.blockInput) choose(palette.selectedIndex);
            palette.selectedIndex = editor.currentset;
            palette.blur();
        });

        let enabled = false;
        function toggle() {
            enabled = !enabled;
            mode.setAttribute('aria-pressed', String(enabled));
        }
        const mode = button('glyph-mode', '1–0', toggle);
        mode.title = 'Number keys draw glyphs (Ctrl+Space). Use [ ] for palettes. Esc exits.';
        mode.setAttribute('aria-label', 'Draw glyphs with number keys');
        mode.setAttribute('aria-pressed', 'false');
        mode.setAttribute('aria-keyshortcuts', 'Control+Space');

        function stamp(index) {
            editor.insertChar(sets[editor.currentset][index]);
            editor.testCursorValid();
            editor.adjustCursorMarker();
        }
        const labels = '1234567890-';
        const keys = sets[0].map((_, i) => {
            const key = button('glyph-key', labels[i], () => stamp(i));
            const canvas = document.createElement('canvas');
            key.append(canvas);
            return {key, canvas};
        });

        // Redraw on the editor's normal color, palette and font changes.
        const original = editor.redrawKeys;
        editor.redrawKeys = function () {
            this.currentset = Math.min(this.currentset, sets.length - 1);
            original.call(this);
            palette.selectedIndex = this.currentset;
            const font = this.mainCanvas.font;
            keys.forEach(({key, canvas}, i) => {
                let code = sets[this.currentset][i];
                if (this.reverse && this.reverse.html() === 'on') code ^= 0x80;
                const label = 'Insert character ' + code + ' (F' + (i + 1) + ')';
                key.title = label;
                key.setAttribute('aria-label', label);
                canvas.width = font.width;
                canvas.height = font.height;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = this.colors[this.backgroundColor].getRGBString();
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(font.image, code * font.width, this.charColor * font.height,
                    font.width, font.height, 0, 0, font.width, font.height);
            });
        };
        editor.redrawKeys();

        // Keep native keyboard interaction out of the document-wide legacy handlers.
        for (const type of ['keydown', 'keypress', 'keyup']) {
            bar.addEventListener(type, event => {
                event.stopPropagation();
                if (type === 'keydown' && event.key === 'Escape') {
                    event.target.blur();
                    if (enabled) toggle();
                }
            });
        }
        document.addEventListener('keydown', event => {
            if (editor.blockInput || event.defaultPrevented || event.isComposing ||
                event.altKey || event.metaKey || event.shiftKey ||
                event.target.closest('input, textarea, select, button, [contenteditable]')) return;
            if (event.ctrlKey && event.code === 'Space') {
                if (!event.repeat) toggle();
            } else if (enabled && !event.ctrlKey) {
                const index = labels.indexOf(event.key);
                if (index >= 0 && index < keys.length) stamp(index);
                else if (event.key === '[') choose(editor.currentset - 1);
                else if (event.key === ']') choose(editor.currentset + 1);
                else if (event.key === 'Escape') toggle();
                else return;
            } else return;
            event.preventDefault();
            event.stopPropagation();
        }, true);
    }

    if (editor.keysetCanvas) mount();
    else window.addEventListener('load', mount, {once: true});
})(ansi);
