"use strict";

const slider = document.getElementById("epsilon");
const canvas = document.getElementById("plot");
const context = canvas.getContext("2d");

// For z = x + iy on the upper contour, put a = |z|² - ε².
// Minimizing ||u - z u'||² - ε² ||u'||² with u(0)=0 gives the
// first boundary crossing at a = ε sin(θ)/θ for x = ε cos(θ),
// or a = ε sinh(t)/t for x = ε cosh(t).
function upperContour(epsilon) {
    const points = [[-epsilon, 0]];
    for (let i = 1; i < 80; i++) {
        const angle = Math.PI * (1 - i / 80);
        const s = epsilon * Math.sin(angle);
        points.push([epsilon * Math.cos(angle), Math.sqrt(s / angle + s * s)]);
    }
    points.push([epsilon, Math.sqrt(epsilon)]);

    // The right endpoint has y=0, or ε t sinh(t) = 1.
    let lo = 0, hi = Math.asinh(1 / epsilon) + 1;
    for (let i = 0; i < 48; i++) {
        const mid = (lo + hi) / 2;
        if (epsilon * mid * Math.sinh(mid) < 1) lo = mid;
        else hi = mid;
    }
    const tip = (lo + hi) / 2;
    for (let i = 1; i < 240; i++) {
        const t = tip * Math.sin(Math.PI * i / 480);
        const s = epsilon * Math.sinh(t);
        points.push([epsilon * Math.cosh(t), Math.sqrt(Math.max(0, s / t * (1 - s * t)))]);
    }
    points.push([epsilon * Math.cosh(tip), 0]);
    return points;
}

function draw() {
    const epsilon = 10 ** Number(slider.value);
    const points = upperContour(epsilon);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    const pixelsWide = Math.round(width * pixelRatio), pixelsHigh = Math.round(height * pixelRatio);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);

    // Fixed, equal scales make changes in size and shape comparable.
    const scale = Math.min((width - 60) / 0.72, (height - 48) / 0.6);
    const ox = width / 2 - 0.2 * scale, oy = height / 2;
    const px = x => ox + x * scale, py = y => oy - y * scale;
    function line(x1, y1, x2, y2, color) {
        context.beginPath();
        context.moveTo(px(x1), py(y1));
        context.lineTo(px(x2), py(y2));
        context.strokeStyle = color;
        context.lineWidth = 1;
        context.stroke();
    }

    context.font = "12px system-ui, sans-serif";
    context.fillStyle = "#5c5854";
    context.textAlign = "center";
    for (let i = -1; i <= 5; i++) {
        const x = i / 10;
        line(x, -0.3, x, 0.3, i === 0 ? "#8c8883" : "#eceae6");
        context.fillText(String(x), px(x), py(-0.3) + 16);
    }
    context.textAlign = "right";
    for (let i = -3; i <= 3; i++) {
        const y = i / 10;
        line(-0.16, y, 0.56, y, i === 0 ? "#8c8883" : "#eceae6");
        context.fillText(String(y), px(-0.16) - 4, py(y) + 4);
    }
    context.fillText("Re z", px(0.56) + 14, oy - 8);
    context.fillText("Im z", ox + 12, py(0.3) - 8);

    context.beginPath();
    context.moveTo(px(points[0][0]), oy);
    for (const [x, y] of points) context.lineTo(px(x), py(y));
    for (let i = points.length - 2; i >= 0; i--) {
        const [x, y] = points[i];
        context.lineTo(px(x), py(-y));
    }
    context.closePath();
    context.fillStyle = "rgba(220, 39, 55, 0.27)";
    context.fill();
    context.strokeStyle = "#b62732";
    context.lineWidth = 2;
    context.stroke();
    context.beginPath();
    context.arc(ox, oy, 3.5, 0, 2 * Math.PI);
    context.fillStyle = "#252423";
    context.fill();

    const value = Number(epsilon.toPrecision(3)).toString();
    document.getElementById("reading").textContent = "ε = " + value;
    slider.setAttribute("aria-valuetext", "epsilon " + value);
    document.getElementById("extent").textContent =
        "The red region extends along the real axis from " + (-epsilon).toPrecision(3) +
        " to " + points[points.length - 1][0].toPrecision(3) + ".";
}

let pendingFrame = false;
function scheduleDraw() {
    if (pendingFrame) return;
    pendingFrame = true;
    requestAnimationFrame(() => {
        pendingFrame = false;
        draw();
    });
}

slider.addEventListener("input", scheduleDraw);
new ResizeObserver(scheduleDraw).observe(canvas);
scheduleDraw();
