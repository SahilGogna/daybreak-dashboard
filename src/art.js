// Interactive artwork. Keep the water, moon and score SVG nodes alive as values move.
(function (D) {
  'use strict';
  const sequence = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  function polar(degrees, radius, center = 100) {
    const angle = degrees * Math.PI / 180;
    return [center + Math.cos(angle) * radius, center + Math.sin(angle) * radius];
  }
  function ticks(n, span, start, r, s, l, center = 100) {
    return sequence(n, i => {
      const a = start + i * span / (span === 360 ? n : n - 1);
      return `<path d="M${polar(a, r, center)}L${polar(a, r + (i % 5 ? s : l), center)}"
        opacity="${i % 5 ? .35 : .88}" />`;
    });
  }
  function scoreRing() {
    return `<svg viewBox="0 0 200 200" class="score-ring" aria-hidden="true">
      <defs>
        <linearGradient id="honey" x1=".3" y1="1" x2=".65" y2="0">
          <stop stop-color="var(--accent-hot)"/><stop offset=".5" stop-color="var(--accent)"/>
          <stop offset="1" stop-color="var(--accent-light)"/>
        </linearGradient>
        <linearGradient id="rim" x2=".4" y2="1">
          <stop stop-color="white" stop-opacity=".58"/><stop offset=".33" stop-color="white" stop-opacity=".07"/>
          <stop offset=".8" stop-color="white" stop-opacity=".24"/><stop offset="1" stop-color="white" stop-opacity=".46"/>
        </linearGradient>
        <radialGradient id="lens"><stop stop-color="#131d30" stop-opacity=".1"/>
          <stop offset=".88" stop-color="#172135" stop-opacity=".26"/><stop offset="1" stop-color="white" stop-opacity=".1"/>
        </radialGradient>
      </defs>
      <g stroke="currentColor" stroke-width="1.35">${ticks(100,360,-90,90,3.5,7)}</g>
      <circle cx="100" cy="100" r="84" fill="url(#lens)" stroke="url(#rim)" stroke-width="1"/>
      <circle cx="100" cy="100" r="76" fill="none" stroke="#081328" stroke-width="13" opacity=".24"/>
      <circle cx="100" cy="100" r="76" fill="none" stroke="white" stroke-width="10" opacity=".14"/>
      <circle cx="100" cy="100" r="67.5" fill="none" stroke="url(#rim)" stroke-width="1"/>
      <g transform="rotate(-90 100 100)" fill="none" stroke-linecap="round">
        <circle class="ring-sweep glow" cx="100" cy="100" r="76" pathLength="100" stroke="var(--accent-hot)" stroke-width="14"/>
        <circle class="ring-sweep" cx="100" cy="100" r="76" pathLength="100" stroke="url(#honey)" stroke-width="10"/>
        <circle class="ring-sweep" cx="100" cy="100" r="79.8" pathLength="100" stroke="white" stroke-opacity=".52" stroke-width="1"/>
      </g>
      <g class="ring-dot"><circle cx="100" cy="24" r="9" fill="var(--accent)" opacity=".36"/>
        <circle cx="100" cy="24" r="5.2" fill="#fffaf0"/></g>
    </svg>`;
  }

  function glass() {
    return `<svg class="glass-art" viewBox="0 0 124 170" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="cup-wall">
          <stop stop-color="#16233b" stop-opacity=".8"/><stop offset=".035" stop-color="#f7fbff" stop-opacity=".94"/>
          <stop offset=".08" stop-color="#7aa3d5" stop-opacity=".48"/><stop offset=".14" stop-color="#061528" stop-opacity=".45"/>
          <stop offset=".22" stop-color="#d6edff" stop-opacity=".2"/><stop offset=".57" stop-color="white" stop-opacity=".035"/>
          <stop offset=".81" stop-color="#a8d2fe" stop-opacity=".19"/><stop offset=".9" stop-color="#051e3d" stop-opacity=".47"/>
          <stop offset=".96" stop-color="#daecff" stop-opacity=".65"/><stop offset="1" stop-color="#405d7c" stop-opacity=".75"/>
        </linearGradient>
        <linearGradient id="cup-lip">
          <stop stop-color="white"/><stop offset=".27" stop-color="#6d92b5"/><stop offset=".45" stop-color="#dbefff"/>
          <stop offset=".72" stop-color="white" stop-opacity=".38"/><stop offset="1" stop-color="#f5fbff"/>
        </linearGradient>
        <radialGradient id="cup-water" cx=".45" cy=".4" r=".69">
          <stop stop-color="#99dcff" stop-opacity=".9"/><stop offset=".48" stop-color="#439ded" stop-opacity=".84"/>
          <stop offset=".78" stop-color="#1558b7" stop-opacity=".81"/><stop offset="1" stop-color="#062454"/>
        </radialGradient>
        <linearGradient id="cup-surface" x2=".12" y2="1">
          <stop stop-color="#d9f9ff"/><stop offset=".3" stop-color="#74cafa"/><stop offset=".78" stop-color="#327fcc"/>
          <stop offset="1" stop-color="#b7eeff"/>
        </linearGradient>
        <linearGradient id="cup-foot" x2="0" y2="1">
          <stop stop-color="#336caa" stop-opacity=".1"/><stop offset=".44" stop-color="#b0e6ff"/>
          <stop offset=".7" stop-color="#316bb8"/><stop offset=".8" stop-color="#083b78"/><stop offset="1" stop-color="#c4edff"/>
        </linearGradient>
        <clipPath id="cup-inside"><path d="M16 16H108L94 143Q92 150 62 150T30 143Z"/></clipPath>
        <clipPath id="cup-liquid"><rect id="liquid-bound" x="0" width="124" y="150" height="143"/></clipPath>
      </defs>
      <ellipse cx="62" cy="156" rx="38" ry="6" fill="#091a35" opacity=".42" style="filter:blur(4px)"/>
      <path d="M12 14L27 151C28 162 96 162 97 151L112 14" fill="url(#cup-wall)" stroke="#b9d8f6" stroke-width="1.2"/>
      <ellipse cx="62" cy="14" rx="49.8" ry="8.2" fill="#254872" fill-opacity=".27" stroke="url(#cup-lip)" stroke-width="2"/>
      <ellipse cx="62" cy="14.2" rx="46.8" ry="5.8" stroke="#132443" stroke-opacity=".72" stroke-width="1.3"/>
      <g clip-path="url(#cup-inside)">
        <g clip-path="url(#cup-liquid)">
          <rect x="12" y="18" width="100" height="135" fill="url(#cup-water)"/>
          <ellipse cx="62" cy="144" rx="31" ry="5.4" fill="#97ddff" opacity=".38"/>
          ${sequence(18,i => `<circle class="air" cx="${37 + (i * 19) % 50}" cy="${48 + (i * 31) % 92}"
            r="${i % 3 * .46 + .74}" fill="#ebfaff" fill-opacity=".45" stroke="#2166ae" stroke-width=".55"
            style="--wait:-${(i*.37).toFixed(2)}s;--span:${3 + i%4}s"/>`)}
        </g>
        <g id="meniscus">
          <g class="slosh">
            <ellipse cx="62" cy="0" rx="48" ry="6.7" fill="url(#cup-surface)" stroke="#d5f9ff"/>
            <path d="M18 1Q45 10 84 5" stroke="#fff" stroke-width="1.25" opacity=".78"/>
          </g>
        </g>
        <path d="M18 14L32 144Q34 148 43 148L28 20Z" fill="white" opacity=".13"/>
        <path d="M22 19L31 102M104 21L95 93" stroke="white" stroke-width="2.5" opacity=".41"/>
        <path d="M94 22L89 68" stroke="white" opacity=".2" stroke-width="4"/>
        <path d="M104 80L96 145" stroke="#074588" stroke-width="4" opacity=".44"/>
      </g>
      <path d="M27 143C34 154 90 154 97 143L96 151C94 161 30 161 28 151Z" fill="url(#cup-foot)" stroke="url(#cup-lip)"/>
      <path d="M16 19L30 149M108 20L95 144" stroke="#e8f5ff" stroke-width="1" opacity=".46"/>
      <path d="M12 14C15 26 108 26 112 14" fill="none" stroke="url(#cup-lip)" stroke-width="1.5"/>
      <g class="pour">
        <path d="M62 -4L62 150" stroke="#90ddff" stroke-opacity=".38" stroke-width="7" stroke-linecap="round"/>
        <path d="M60 -4L60 150" stroke="#eefbff" stroke-opacity=".78" stroke-width="1.7"/>
      </g>
    </svg>`;
  }
  function moonDial() {
    return `<svg class="orbit" viewBox="0 0 200 177" fill="none" aria-hidden="true">
      <defs><linearGradient id="lunar" y1="1" y2="0" x2=".8">
        <stop stop-color="#8686fe"/><stop offset=".65" stop-color="#b6a5ff"/><stop offset="1" stop-color="#ede3ff"/>
      </linearGradient></defs>
      <g stroke="white" stroke-width="1.5">${ticks(31,250,145,87,3,7)}</g>
      <path d="M${polar(145,78)}A78 78 0 1 1 ${polar(395,78)}" stroke="white" stroke-opacity=".17" stroke-width="5" stroke-linecap="round"/>
      <path d="M${polar(145,78)}A78 78 0 1 1 ${polar(395,78)}" stroke="url(#lunar)" stroke-width="5" pathLength="100" stroke-linecap="round" class="sleep-sweep"/>
      <g class="sleep-dot"><circle cx="178" cy="100" r="12" fill="#c8b8ff" opacity=".36"/>
        <circle cx="178" cy="100" r="7.2" fill="white"/></g>
    </svg><div class="moon-face"><span></span></div>`;
  }
  function summitTrail() {
    // Coordinates trace the snow ridge in the accompanying 3:1 photograph.
    return `<svg class="trail" viewBox="0 0 1260 420" preserveAspectRatio="none" aria-hidden="true">
      <defs><filter id="spark" x="-70%" y="-70%" width="240%" height="240%">
        <feGaussianBlur stdDeviation="6"/></filter></defs>
      <path class="route" d="M470 378 Q530 306 619 290 T752 236 T841 186 T960 96" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 10" stroke-linecap="round" opacity=".86"/>
      <path class="trail-lit" d="M470 378 Q530 306 619 290 T752 236 T841 186 T960 96" fill="none" stroke="#ffb957" stroke-width="5" stroke-linecap="round" pathLength="100"/>
      <g class="steps"></g>
    </svg>`;
  }

  Object.assign(D, { polar, ticks, scoreRing, glass, moonDial, summitTrail });
})(Daybreak);
