const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const textEditor = document.getElementById("textEditor");

let layers = [{ id: Date.now(), name: "طبقة 1", elements: [], visible: true }];
let activeLayerId = layers[0].id;
let activeObj = null;
let tool = 'select';
let shapeToDraw = null;
let isDrawing = false;
let startX, startY, dragOffX, dragOffY;

// الأدوات
document.querySelectorAll('.t-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.t-btn, .s-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        tool = btn.dataset.tool;
    };
});

document.querySelectorAll('.s-btn').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.t-btn, .s-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        tool = 'shape';
        shapeToDraw = btn.dataset.shape;
    };
});

// الصور
document.getElementById('imgInp').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (f) => {
        const img = new Image();
        img.onload = () => {
            const layer = layers.find(l => l.id === activeLayerId);
            const newImg = { id: Date.now(), type: 'image', img, x: 50, y: 50, w: img.width/2, h: img.height/2 };
            layer.elements.push(newImg);
            render();
        };
        img.src = f.target.result;
    };
    reader.readAsDataURL(file);
};

// الفعاليات
canvas.onmousedown = (e) => {
    const x = e.offsetX, y = e.offsetY;
    isDrawing = true; startX = x; startY = y;
    const layer = layers.find(l => l.id === activeLayerId);

    if (tool === 'select') {
        findActive(x, y);
    } else if (tool === 'text') {
        const fontSize = 45; // حجم افتراضي 45px
        ctx.font = `${fontSize}px Arial`;
        const content = "نص جديد";
        const newTxt = { id: Date.now(), type: 'text', content, x, y, w: ctx.measureText(content).width, h: fontSize, color: document.getElementById('colorPicker').value, size: fontSize };
        layer.elements.push(newTxt);
        activeObj = newTxt;
    } else {
        const newEl = { id: Date.now(), type: tool, shape: shapeToDraw, x, y, w: 1, h: 1, color: tool === 'eraser' ? '#FFFFFF' : document.getElementById('colorPicker').value, size: document.getElementById('sizeSlider').value, points: (tool === 'pen' || tool === 'eraser') ? [{x,y}] : [] };
        layer.elements.push(newEl);
        activeObj = newEl;
    }
    render(); updateUI();
};

canvas.onmousemove = (e) => {
    if (!isDrawing || !activeObj) return;
    const x = e.offsetX, y = e.offsetY;
    if (tool === 'select') {
        activeObj.x = x - dragOffX; activeObj.y = y - dragOffY;
    } else if (tool === 'shape') {
        activeObj.w = x - activeObj.x; activeObj.h = y - activeObj.y;
    } else if (tool === 'pen' || tool === 'eraser') {
        activeObj.points.push({x, y});
    }
    render();
};

window.onmouseup = () => isDrawing = false;

canvas.ondblclick = (e) => {
    findActive(e.offsetX, e.offsetY);
    if (activeObj && activeObj.type === 'text') {
        textEditor.style.display = 'block';
        textEditor.style.left = e.clientX + 'px'; textEditor.style.top = e.clientY + 'px';
        textEditor.value = activeObj.content; textEditor.focus();
        textEditor.onblur = () => { activeObj.content = textEditor.value; textEditor.style.display = 'none'; render(); };
    }
};

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    layers.forEach(l => {
        if (!l.visible) return;
        l.elements.forEach(el => {
            ctx.save();
            ctx.fillStyle = el.color; ctx.strokeStyle = el.color; ctx.lineWidth = el.size;
            if (el.type === 'shape') {
                ctx.beginPath();
                if (el.shape === 'rect') ctx.rect(el.x, el.y, el.w, el.h);
                else if (el.shape === 'circle') ctx.arc(el.x + el.w/2, el.y + el.h/2, Math.abs(el.w/2), 0, Math.PI*2);
                else if (el.shape === 'triangle') { ctx.moveTo(el.x+el.w/2, el.y); ctx.lineTo(el.x, el.y+el.h); ctx.lineTo(el.x+el.w, el.y+el.h); ctx.closePath(); }
                ctx.fill();
            } else if (el.type === 'image') {
                ctx.drawImage(el.img, el.x, el.y, el.w, el.h);
            } else if (el.type === 'text') {
                ctx.font = `${el.size}px Arial`;
                ctx.fillText(el.content, el.x, el.y + parseInt(el.size));
                el.w = ctx.measureText(el.content).width; el.h = parseInt(el.size);
            } else if (el.type === 'pen' || el.type === 'eraser') {
                ctx.beginPath(); ctx.lineCap='round'; el.points.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y)); ctx.stroke();
            }
            if (activeObj === el) { ctx.strokeStyle = '#3b82f6'; ctx.setLineDash([5,5]); ctx.lineWidth=2; ctx.strokeRect(el.x-5, el.y-5, el.w+10, el.h+10); }
            ctx.restore();
        });
    });
}

function findActive(x, y) {
    activeObj = null;
    layers.forEach(l => {
        if (!l.visible) return;
        let found = l.elements.slice().reverse().find(el => x >= el.x && x <= el.x + el.w && y >= el.y && y <= el.y + el.h);
        if (found) { activeObj = found; dragOffX = x - found.x; dragOffY = y - found.y; }
    });
}

window.addNewLayer = () => {
    layers.push({ id: Date.now(), name: `طبقة ${layers.length + 1}`, elements: [], visible: true });
    activeLayerId = layers[layers.length - 1].id;
    updateUI();
};

window.deleteLayer = () => {
    if (layers.length > 1) {
        layers = layers.filter(l => l.id !== activeLayerId);
        activeLayerId = layers[layers.length-1].id;
        render(); updateUI();
    }
};

window.moveLayerUp = () => {
    let i = layers.findIndex(l => l.id === activeLayerId);
    if (i < layers.length - 1) { [layers[i], layers[i+1]] = [layers[i+1], layers[i]]; render(); updateUI(); }
};

window.moveLayerDown = () => {
    let i = layers.findIndex(l => l.id === activeLayerId);
    if (i > 0) { [layers[i], layers[i-1]] = [layers[i-1], layers[i]]; render(); updateUI(); }
};

window.toggleVis = (id, e) => {
    e.stopPropagation();
    const l = layers.find(ly => ly.id === id);
    l.visible = !l.visible; render(); updateUI();
};

function updateUI() {
    const list = document.getElementById('layersList');
    list.innerHTML = '';
    [...layers].reverse().forEach(l => {
        const div = document.createElement('div');
        div.className = `layer-item ${l.id === activeLayerId ? 'active' : ''}`;
        div.innerHTML = `<span>${l.name}</span> <button onclick="toggleVis(${l.id}, event)">${l.visible?'👁':'❌'}</button>`;
        div.onclick = () => { activeLayerId = l.id; updateUI(); render(); };
        list.appendChild(div);
    });
    lucide.createIcons();
}

function saveCanvas() { const link = document.createElement('a'); link.download = 'vstudio-design.png'; link.href = canvas.toDataURL(); link.click(); }
function clearCanvas() { layers = [{ id: Date.now(), name: "طبقة 1", elements: [], visible: true }]; activeLayerId = layers[0].id; activeObj = null; render(); updateUI(); }

updateUI(); render();