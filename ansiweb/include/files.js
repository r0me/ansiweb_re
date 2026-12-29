// Projects retain the editor's native [character, background, foreground] triples.
(function (editor) {
    'use strict';

    function artHeight() {
        // Block fills can extend beyond the last row reached by typing.
        const rows = Math.max(1, Math.ceil(editor.ansiHeight));
        for (let i = editor.rows * editor.columns - 1; i >= rows * editor.columns; --i) {
            const cell = editor.data[i];
            if (cell && (cell.chr !== 32 || +cell.bg !== 0 || +cell.color !== 7)) {
                return Math.floor(i / editor.columns) + 1;
            }
        }
        return Math.min(rows, editor.rows);
    }

    function snapshot() {
        const rows = artHeight();
        const columns = editor.columns;
        const font = editor.fonts.findIndex(pair => pair[0] === editor.mainCanvas.font);
        const data = [];
        for (let i = 0; i < rows * columns; ++i) {
            const cell = editor.data[i] || new editor.aChar();
            data.push(+cell.chr, +cell.bg, +cell.color);
        }
        return {version: 1, columns, rows, font, data};
    }

    function validate(project) {
        const {version, columns, rows, font, data} = project || {};
        if (version !== 1 || columns !== editor.columns ||
            !Number.isInteger(rows) || rows < 1 || rows > editor.rows ||
            !Number.isInteger(font) || !editor.fonts[font] ||
            !Array.isArray(data) || data.length !== rows * columns * 3 ||
            data.some((n, i) => !Number.isInteger(n) || n < 0 || n > (i % 3 ? 15 : 255))) {
            throw new Error('Invalid ANSIWeb project');
        }
    }

    function restore(project) {
        validate(project);
        editor.data = new Array(editor.rows * editor.columns);
        editor.setData(project.data);
        editor.ansiHeight = project.rows;
        editor.scroll = 0;
        editor.cursorPos = new editor.vec2();
        editor.shiftDown = false;
        editor.shiftPos.x = -1;
        editor.mode = editor.MODE_EDIT;
        editor.setStatus('');
        editor.updateBlockMarker();
        editor.mainCanvasElement.stop(true).css({top: 0});
        editor.blockMarkerElement.css({marginTop: 0});
        [editor.mainCanvas, editor.previewCanvas].forEach((canvas, index) => {
            canvas.setFont(editor.fonts[project.font][index]);
            canvas.ansiHeight = project.rows;
            canvas.clear();
            canvas.draw(editor.data);
        });
        editor.resizeCanvas(0);
        editor.redrawKeys();
        editor.testCursorValid();
        editor.adjustCursorMarker();
        return true;
    }

    function download(blob, name) {
        if (!blob) {
            alert('Unable to create the download.');
            return;
        }
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }

    function save() {
        const project = snapshot();
        try {
            validate(project);
        } catch {
            alert('This drawing contains an unsupported character or color. Save a PNG to keep a copy.');
            return;
        }
        download(new Blob([JSON.stringify(project)], {type: 'application/json'}), 'ansiweb.json');
    }

    function open() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.onchange = async () => {
            const file = input.files[0];
            if (!file) return;
            let project;
            try {
                if (file.size > 2 * 1024 * 1024) throw new Error('Project too large');
                project = JSON.parse(await file.text());
                validate(project);
            } catch {
                alert('Choose an ANSIWeb JSON project up to 2 MB. Your drawing is unchanged.');
                return;
            }
            if (confirm('Replace the current drawing with this project?')) {
                restore(project);
                document.dispatchEvent(new Event("project-opened"));
            }
        };
        input.click();
    }

    function png() {
        // Render from cells so the export excludes viewport clipping and UI overlays.
        const image = document.createElement('canvas');
        const font = editor.mainCanvas.font;
        const rows = artHeight();
        image.width = editor.columns * font.width;
        image.height = rows * font.height;
        const canvas = new editor.aCanvas();
        canvas.init(image);
        canvas.setFont(font);
        canvas.setColors(editor.colors);
        canvas.ansiHeight = rows;
        canvas.draw(editor.data);
        image.toBlob(blob => download(blob, 'ansiweb.png'), 'image/png');
    }

    window.projectFiles = {save, open, png, snapshot, restore};
})(window.ansi);
