// Bind after the bitmap fonts and the original editor have initialized.
(function (editor, files) {
    function start() {
        if (!editor.mainCanvasElement) return;
        const nav = document.querySelector('.editnav');
        const canvas = editor.mainCanvasElement[0];
        const viewport = editor.mainCanvasContainer[0];
        const past = [], future = [];
        function capture() {
            const project = files.snapshot();
            project.data = Uint8Array.from(project.data);
            return {project, x: editor.cursorPos.x, y: editor.cursorPos.y + editor.scroll, scroll: editor.scroll};
        }
        function travel(from, to) {
            if (!from.length) return;
            to.push(capture());
            const {project, x, y, scroll} = from.pop();
            files.restore({...project, data: Array.from(project.data)});
            editor.scroll = Math.max(0, Math.min(editor.rows - editor.height, Math.max(scroll, y - editor.height + 1)));
            editor.cursorPos.x = x;
            editor.cursorPos.y = y - editor.scroll;
            editor.resizeCanvas(0);
            update();
        }
        function update() {
            undo.setAttribute('aria-disabled', !past.length);
            redo.setAttribute('aria-disabled', !future.length);
            editor.adjustCursorMarker();
            editor.adjustPreviewFrameMarker();
        }
        const shrink = nav.children[1];
        shrink.title = 'Show fewer rows';
        nav.children[2].title = 'Show more rows';
        function tool(label, action) {
            const link = document.createElement('a');
            link.href = '#ansiweb1';
            link.textContent = label;
            link.onclick = event => {
                event.preventDefault();
                if (!editor.blockInput) action();
            };
            nav.insertBefore(link, shrink);
            return link;
        }
        tool('open', files.open);
        tool('png', files.png);
        const undo = tool('undo', () => travel(past, future));
        const redo = tool('redo', () => travel(future, past));
        tool('clear', () => editor.clearScreen());
        document.addEventListener('project-opened', () => {
            past.length = future.length = 0;
            viewport.scrollLeft = 0;
            update();
        });

        // One history entry per editing operation, including nested block commands.
        let editing = false;
        function track(name, accepts = () => true) {
            const original = editor[name];
            editor[name] = function (...args) {
                if (editing || !accepts(...args)) return original.apply(this, args);
                const before = capture();
                editing = true;
                try {
                    const result = original.apply(this, args);
                    const after = files.snapshot();
                    const old = before.project;
                    if (old.font !== after.font || old.rows !== after.rows ||
                        after.data.some((v, i) => v !== old.data[i])) {
                        past.push(before);
                        if (past.length > 50) past.shift();
                        future.length = 0;
                        editor.ansiHeight = editor.mainCanvas.ansiHeight = editor.previewCanvas.ansiHeight = after.rows;
                        update();
                    }
                    return result;
                } finally {
                    editing = false;
                }
            };
        }
        for (const method of ['insertChar', 'insertLine', 'deleteLine', 'insertColumn',
            'deleteColumn', 'clearScreen', 'toggleFont', 'pasteBlockData', 'blockFillChar',
            'blockFillCharColor', 'blockFillBackgroundColor', 'blockErase']) track(method);
        track('onSpecialKey', event => event.keyCode === editor.KEY_BACKSPACE);

        canvas.addEventListener('click', event => {
            if (editor.blockInput) return;
            const bounds = canvas.getBoundingClientRect();
            editor.cursorPos.x = Math.floor((event.clientX - bounds.left) / editor.mainCanvas.font.width);
            editor.cursorPos.y = Math.floor((event.clientY - bounds.top) / editor.mainCanvas.font.height) - editor.scroll;
            editor.testCursorValid();
            editor.adjustCursorMarker();
        });
        viewport.addEventListener('scroll', () => editor.adjustCursorMarker());
        window.addEventListener('resize', update);
        new ResizeObserver(update).observe(document.querySelector('.header'));
        nav.addEventListener('keypress', event => {
            if (event.key === 'Enter') event.stopPropagation();
        });
        nav.addEventListener('click', event => {
            if (event.detail) event.target.blur();
            event.preventDefault();
        });
        document.addEventListener('keydown', event => {
            const key = event.key.toLowerCase();
            if (editor.blockInput && key === 'escape') editor.toggleHelp();
            else if (!editor.blockInput && event.altKey && key === 't') nav.firstElementChild.focus();
            else if (event.target.closest('a') && key === 'escape') event.target.blur();
            else if (!editor.blockInput && (event.ctrlKey || event.metaKey) && !event.altKey) {
                if (key === 'z') (event.shiftKey ? redo : undo).click();
                else if (key === 's') files.save();
                else if (key === 'o') files.open();
                else return;
            } else {
                if (event.target.closest('a') && ['Tab','Enter',' '].includes(event.key)) {
                    event.stopPropagation();
                    if (key === ' ') {
                        event.preventDefault();
                        event.target.click();
                    }
                }
                return;
            }
            event.preventDefault();
            event.stopPropagation();
        }, true);
        update();
    }
    if (editor.mainCanvasElement) start();
    else window.addEventListener('load', start, {once: true});
})(ansi, projectFiles);
