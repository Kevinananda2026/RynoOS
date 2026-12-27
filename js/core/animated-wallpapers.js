/**
 * RynoOS Animated Wallpapers
 * 6 dynamic wallpaper effects rendered as pure CSS animation layers.
 * Reference format stored in settings: `dynamic:<id>` (e.g. `dynamic:flow-light`).
 *
 * Effects (matching the official picker):
 *  - flow-light   流光: two soft glows drift along opposite trajectories
 *  - breathing    呼吸: a centered glow slowly brightens and dims
 *  - aurora       极光: three horizontal soft bands each drift sideways
 *  - ripple       涟漪: three rings expand from the center and fade out
 *  - star-shift   星移: two layers of star dots shift diagonally
 *  - light-wheel  光轮: a soft conic gradient slowly rotates
 */
const AnimatedWallpapers = (() => {
    const PREFIX = 'dynamic:';

    const WALLPAPERS = [
        {
            id: 'flow-light',
            nameKey: 'wallpaper.dynamic.flow-light',
            dark: false,
            css: `
.ryno-anim-flow-light {
    position: absolute; inset: 0; overflow: hidden; pointer-events: none;
    background: linear-gradient(160deg, #0b1026 0%, #1a2342 45%, #2b3a5e 80%, #141b33 100%);
}
.ryno-anim-flow-light .fx { position: absolute; border-radius: 50%; filter: blur(46px); mix-blend-mode: screen; opacity: 0; }
.ryno-anim-flow-light .fx-a {
    width: 46vw; height: 46vw; min-width: 420px; min-height: 420px; left: -12%; top: 8%;
    background: radial-gradient(circle, rgba(120,190,255,.85) 0%, rgba(120,190,255,.25) 45%, transparent 70%);
    animation: ryno-flow-a 13s ease-in-out infinite alternate;
}
.ryno-anim-flow-light .fx-b {
    width: 40vw; height: 40vw; min-width: 380px; min-height: 380px; right: -10%; bottom: 4%;
    background: radial-gradient(circle, rgba(255,150,220,.75) 0%, rgba(255,150,220,.2) 42%, transparent 68%);
    animation: ryno-flow-b 16s ease-in-out infinite alternate;
}
@keyframes ryno-flow-a {
    0%   { transform: translate(0, 0) scale(1); opacity: 0; }
    12%  { opacity: .95; }
    50%  { transform: translate(32vw, 18vh) scale(1.18); opacity: .85; }
    88%  { opacity: .95; }
    100% { transform: translate(-6vw, 42vh) scale(1.05); opacity: 0; }
}
@keyframes ryno-flow-b {
    0%   { transform: translate(0, 0) scale(1); opacity: 0; }
    14%  { opacity: .9; }
    50%  { transform: translate(-30vw, -20vh) scale(1.22); opacity: .8; }
    86%  { opacity: .9; }
    100% { transform: translate(4vw, -40vh) scale(1.02); opacity: 0; }
}`
        },
        {
            id: 'breathing',
            nameKey: 'wallpaper.dynamic.breathing',
            dark: false,
            css: `
.ryno-anim-breathing {
    position: absolute; inset: 0; overflow: hidden; pointer-events: none;
    background: radial-gradient(120% 120% at 50% 45%, #121a33 0%, #0a0f22 55%, #060a18 100%);
}
.ryno-anim-breathing .fx { position: absolute; border-radius: 50%; mix-blend-mode: screen; }
.ryno-anim-breathing .fx-a {
    width: 72vw; height: 72vw; min-width: 620px; min-height: 620px;
    left: 50%; top: 46%; transform: translate(-50%, -50%);
    background: radial-gradient(circle, rgba(150,200,255,.8) 0%, rgba(150,200,255,.28) 40%, transparent 66%);
    animation: ryno-breathe 7s ease-in-out infinite;
}
@keyframes ryno-breathe {
    0%, 100% { opacity: .12; transform: translate(-50%, -50%) scale(.82); }
    50%      { opacity: .95; transform: translate(-50%, -50%) scale(1.12); }
}`
        },
        {
            id: 'aurora',
            nameKey: 'wallpaper.dynamic.aurora',
            dark: false,
            css: `
.ryno-anim-aurora {
    position: absolute; inset: 0; overflow: hidden; pointer-events: none;
    background: linear-gradient(180deg, #04121f 0%, #0a1e35 55%, #06283d 100%);
}
.ryno-anim-aurora .fx { position: absolute; height: 34vh; left: -15%; right: -15%; filter: blur(36px); mix-blend-mode: screen; opacity: 0; border-radius: 100%; }
.ryno-anim-aurora .fx-a { top: 8%;  background: linear-gradient(90deg, transparent, rgba(0,220,160,.8), rgba(80,255,200,.5), transparent); animation: ryno-aurora 16s ease-in-out infinite; }
.ryno-anim-aurora .fx-b { top: 38%; background: linear-gradient(90deg, transparent, rgba(90,160,255,.75), rgba(160,120,255,.5), transparent); animation: ryno-aurora 21s ease-in-out infinite reverse; }
.ryno-anim-aurora .fx-c { top: 66%; background: linear-gradient(90deg, transparent, rgba(255,120,190,.6), rgba(255,190,120,.45), transparent); animation: ryno-aurora 26s ease-in-out infinite; }
@keyframes ryno-aurora {
    0%   { transform: translateX(-12%) skewX(-6deg); opacity: 0; }
    10%  { opacity: .85; }
    45%  { transform: translateX(6%) skewX(4deg); opacity: .7; }
    80%  { opacity: .85; }
    100% { transform: translateX(14%) skewX(-3deg); opacity: 0; }
}`
        },
        {
            id: 'ripple',
            nameKey: 'wallpaper.dynamic.ripple',
            dark: true,
            css: `
.ryno-anim-ripple {
    position: absolute; inset: 0; overflow: hidden; pointer-events: none;
    background: radial-gradient(110% 110% at 50% 45%, #0e1630 0%, #070b1c 55%, #04071a 100%);
}
.ryno-anim-ripple .fx { position: absolute; left: 50%; top: 46%; border-radius: 50%; transform: translate(-50%, -50%); }
.ryno-anim-ripple .fx-a {
    width: 26vw; height: 26vw; min-width: 260px; min-height: 260px;
    border: 2px solid rgba(140,190,255,.7); box-shadow: 0 0 38px rgba(140,190,255,.35) inset;
    animation: ryno-ripple 5.2s cubic-bezier(.16,.8,.32,1) infinite;
}
.ryno-anim-ripple .fx-b {
    width: 26vw; height: 26vw; min-width: 260px; min-height: 260px;
    border: 2px solid rgba(150,255,210,.6); box-shadow: 0 0 38px rgba(150,255,210,.3) inset;
    animation: ryno-ripple 5.2s cubic-bezier(.16,.8,.32,1) infinite 1.75s;
}
.ryno-anim-ripple .fx-c {
    width: 26vw; height: 26vw; min-width: 260px; min-height: 260px;
    border: 2px solid rgba(255,170,220,.55); box-shadow: 0 0 38px rgba(255,170,220,.28) inset;
    animation: ryno-ripple 5.2s cubic-bezier(.16,.8,.32,1) infinite 3.5s;
}
@keyframes ryno-ripple {
    0%   { transform: translate(-50%, -50%) scale(.2); opacity: 0; }
    22%  { opacity: .9; }
    100% { transform: translate(-50%, -50%) scale(2.6); opacity: 0; }
}`
        },
        {
            id: 'star-shift',
            nameKey: 'wallpaper.dynamic.star-shift',
            dark: true,
            css: `
.ryno-anim-star-shift {
    position: absolute; inset: 0; overflow: hidden; pointer-events: none;
    background: radial-gradient(120% 120% at 30% 30%, #131b3a 0%, #0a0f24 55%, #05071a 100%);
}
.ryno-anim-star-shift .fx { position: absolute; inset: -20%; opacity: 0; }
.ryno-anim-star-shift .fx-a { animation: ryno-star-a 24s linear infinite; }
.ryno-anim-star-shift .fx-b { animation: ryno-star-b 32s linear infinite; }
@keyframes ryno-star-a {
    0%   { transform: translate(-12%, -8%); opacity: 0; }
    6%   { opacity: .9; }
    50%  { transform: translate(8%, 12%); opacity: .7; }
    94%  { opacity: .9; }
    100% { transform: translate(-12%, 22%); opacity: 0; }
}
@keyframes ryno-star-b {
    0%   { transform: translate(10%, 6%); opacity: 0; }
    6%   { opacity: .8; }
    50%  { transform: translate(-10%, -14%); opacity: .6; }
    94%  { opacity: .8; }
    100% { transform: translate(14%, -22%); opacity: 0; }
}`,
            extra: `
.ryno-anim-star-shift .fx-a, .ryno-anim-star-shift .fx-b { background-image: radial-gradient(1.6px 1.6px at 20% 30%, rgba(255,255,255,.9) 0, transparent 60%),
    radial-gradient(1.2px 1.2px at 40% 70%, rgba(255,255,255,.7) 0, transparent 60%),
    radial-gradient(1.8px 1.8px at 60% 20%, rgba(255,255,255,.85) 0, transparent 60%),
    radial-gradient(1.1px 1.1px at 75% 55%, rgba(255,255,255,.6) 0, transparent 60%),
    radial-gradient(1.4px 1.4px at 85% 85%, rgba(255,255,255,.8) 0, transparent 60%),
    radial-gradient(1.2px 1.2px at 30% 90%, rgba(255,255,255,.65) 0, transparent 60%),
    radial-gradient(1.5px 1.5px at 50% 50%, rgba(255,255,255,.75) 0, transparent 60%),
    radial-gradient(1px 1px at 12% 60%, rgba(255,255,255,.55) 0, transparent 60%),
    radial-gradient(1.3px 1.3px at 90% 40%, rgba(255,255,255,.7) 0, transparent 60%); }`
        },
        {
            id: 'light-wheel',
            nameKey: 'wallpaper.dynamic.light-wheel',
            dark: false,
            css: `
.ryno-anim-light-wheel {
    position: absolute; inset: 0; overflow: hidden; pointer-events: none;
    background: #0a0e20;
}
.ryno-anim-light-wheel .fx {
    position: absolute; left: 50%; top: 48%; width: 130vw; height: 130vw;
    min-width: 900px; min-height: 900px; transform: translate(-50%, -50%);
    filter: blur(58px); mix-blend-mode: screen; opacity: 0;
    background: conic-gradient(from 0deg,
        rgba(120,180,255,.9), rgba(255,140,220,.75), rgba(120,255,200,.8),
        rgba(255,210,120,.7), rgba(150,120,255,.85), rgba(120,180,255,.9));
    animation: ryno-wheel 26s linear infinite;
}
@keyframes ryno-wheel {
    0%   { transform: translate(-50%, -50%) rotate(0deg);   opacity: 0; }
    8%   { opacity: .85; }
    92%  { opacity: .85; }
    100% { transform: translate(-50%, -50%) rotate(360deg); opacity: 0; }
}`
        }
    ];

    const registry = new Map(WALLPAPERS.map(w => [w.id, w]));

    function normalize(value) {
        return String(value || '').trim();
    }

    function isDynamic(value) {
        return normalize(value).startsWith(PREFIX);
    }

    function idOf(value) {
        const raw = normalize(value);
        return raw.startsWith(PREFIX) ? raw.slice(PREFIX.length) : '';
    }

    function get(id) {
        return registry.get(id) || null;
    }

    /** Build a full CSS string for one wallpaper (base + extra). */
    function cssFor(id) {
        const w = registry.get(id);
        if (!w) return '';
        return (w.css || '') + (w.extra || '');
    }

    /**
     * Create a DOM layer for a dynamic wallpaper id.
     * Returns a detached div (class ryno-anim-layer) or null.
     */
    function createLayer(id) {
        const w = registry.get(id);
        if (!w) return null;
        const layer = document.createElement('div');
        layer.className = `ryno-anim-layer ryno-anim-${id}`;
        const style = document.createElement('style');
        style.textContent = cssFor(id);
        layer.appendChild(style);
        if (id === 'flow-light') {
            layer.appendChild(createDiv('fx fx-a'));
            layer.appendChild(createDiv('fx fx-b'));
        } else if (id === 'breathing') {
            layer.appendChild(createDiv('fx fx-a'));
        } else if (id === 'aurora') {
            layer.appendChild(createDiv('fx fx-a'));
            layer.appendChild(createDiv('fx fx-b'));
            layer.appendChild(createDiv('fx fx-c'));
        } else if (id === 'ripple') {
            layer.appendChild(createDiv('fx fx-a'));
            layer.appendChild(createDiv('fx fx-b'));
            layer.appendChild(createDiv('fx fx-c'));
        } else if (id === 'star-shift') {
            layer.appendChild(createDiv('fx fx-a'));
            layer.appendChild(createDiv('fx fx-b'));
        } else if (id === 'light-wheel') {
            layer.appendChild(createDiv('fx'));
        }
        return layer;
    }

    function createDiv(className) {
        const d = document.createElement('div');
        d.className = className;
        return d;
    }

    /**
     * Render a preview thumbnail (small animated tile) for the settings grid.
     * Returns a detached element or null.
     */
    function renderPreview(id, className = 'wallpaper-dynamic-preview') {
        const w = registry.get(id);
        if (!w) return null;
        const holder = document.createElement('div');
        holder.className = className;
        holder.style.position = 'relative';
        holder.style.width = '100%';
        holder.style.height = '100%';
        holder.style.overflow = 'hidden';
        holder.style.background = w.dark ? '#0a0e20' : '#10162e';
        const layer = createLayer(id);
        if (layer) holder.appendChild(layer);
        return holder;
    }

    return {
        PREFIX,
        WALLPAPERS,
        ids: () => WALLPAPERS.map(w => w.id),
        isDynamic,
        idOf,
        get,
        cssFor,
        createLayer,
        renderPreview
    };
})();

if (typeof window !== 'undefined') window.AnimatedWallpapers = AnimatedWallpapers;
