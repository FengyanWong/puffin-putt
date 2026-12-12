(function () {
  'use strict';

  const ink = '#122f40', cream = '#fff8d9', red = '#f34a31';
  // Keep the decoration in open water, clear of each hole's playable edges.
  const lights = [[39,36,171], null, [2,2,94], [28,33,159], null,
    [13,25,137], null, null, [4,1,83]];
  const rocks = [[469,465,156], [411,421,186], [527,536,108], [461,438,162],
    [550,551,88], [502,475,132], [554,557,83], [468,451,160], [540,548,96]];

  function image(file, placement) {
    if (!placement) return '';
    const [x,y,size] = placement;
    return `<image href="${file}.svg" x="${x}" y="${y}" width="${size}" height="${size}"/>`;
  }

  function bunker([x,y,rx,ry]) {
    return `<g transform="translate(${x} ${y})">
      <ellipse rx="${rx+3}" ry="${ry+3}" cy="2" fill="#d0ee78"/>
      <ellipse rx="${rx}" ry="${ry}" fill="#cb8a43" stroke="#55702e" stroke-width="3"/>
      <ellipse rx="${rx-2}" ry="${ry-4}" cy="3" fill="#ffe6a2"/>
      <ellipse rx="${rx-3}" ry="${ry-5}" cy="3" fill="url(#grains)"/>
    </g>`;
  }

  function rail([ax,ay,bx,by]) {
    const d = `M${ax} ${ay}L${bx} ${by}`;
    return `<g fill="none" stroke-linecap="round">
      <path d="${d}" stroke="#184733" opacity=".35" stroke-width="24" transform="translate(3 6)"/>
      <path d="${d}" stroke="${ink}" stroke-width="20"/>
      <path d="${d}" stroke="${red}" stroke-width="14"/>
      <path d="${d}" stroke="${cream}" stroke-width="14" stroke-dasharray="13 14" stroke-dashoffset="-7" stroke-linecap="butt"/>
      <path d="${d}" stroke="#fff" stroke-opacity=".45" stroke-width="3" transform="translate(-2 -2)"/>
      <g fill="${ink}"><circle cx="${ax}" cy="${ay}" r="3"/><circle cx="${bx}" cy="${by}" r="3"/></g>
    </g>`;
  }

  function bumper([x,y,r]) {
    return `<g transform="translate(${x} ${y})">
      <circle cx="4" cy="7" r="${r+1}" fill="#17482d" opacity=".36"/>
      <circle r="${r}" fill="${ink}"/>
      <circle cy="-2" r="${r-4}" fill="#b02f25"/>
      <circle cy="-5" r="${r-5}" fill="${red}" stroke="${ink}" stroke-width="3"/>
      <circle cy="-5" r="${r-12}" fill="${cream}"/>
      <circle cy="-5" r="${r-18}" fill="${ink}"/>
      <circle cx="-2" cy="-7" r="4" fill="#ffcd60"/>
      <path d="M${-r+10} -10q2 ${-r+18} ${r-15} ${-r+15}" stroke="#ffab75" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>`;
  }

  function pin([x,y], number) {
    return `<g id="pin" transform="translate(${x} ${y})" style="cursor:pointer">
      <path d="M0 0L43 15l20 8 9-6-26-8Z" fill="#204824" opacity=".22"/>
      <circle r="20" fill="${ink}" stroke="${cream}" stroke-width="5"/>
      <circle r="14" cy="2" fill="#071e2b"/>
      <path d="M0 1V-76" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>
      <path d="M0 1V-76" stroke="${cream}" stroke-width="5"/>
      <path d="M0 0V-76" stroke="${red}" stroke-width="5" stroke-dasharray="8 8"/>
      <path d="M2-73c18-8 33 9 53 2l-8 16 6 15C34-33 21-48 2-41Z" fill="${red}" stroke="${ink}" stroke-width="3.5"/>
      <path d="M6-70q10-3 25 2" fill="none" stroke="#ff9d6b" stroke-width="3"/>
      <text x="23" y="-48" fill="${cream}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="23">${number}</text>
      <circle cy="-77" r="5" fill="#ffcf55" stroke="${ink}" stroke-width="3"/>
    </g>`;
  }

  window.drawIsland = function (hole, index) {
    const [tx,ty] = hole.tee;
    return `<defs>
      <polygon id="shore" points="${hole.coast.join(' ')}"/>
      <pattern id="lawn" width="94" height="94" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <rect width="94" height="94" fill="#91cf4b"/>
        <rect width="47" height="94" fill="#a0d951"/>
        <path d="M14 26l4 4 2-7M65 71l3 4 4-6" stroke="#548c38" stroke-width="2" opacity=".34" fill="none"/>
        <path d="M33 60l3 2 1-5M75 18l3 2 1-5" stroke="#dbf777" stroke-width="2" opacity=".6" fill="none"/>
      </pattern>
      <pattern id="grains" width="28" height="21" patternUnits="userSpaceOnUse" fill="#ca8e48">
        <circle cx="4" cy="12" r="1.6"/><circle cx="17" cy="6" r="1.2"/><circle cx="23" cy="16" r="1"/>
        <path d="M9 17h5M23 4h3" stroke="#fff8cc" stroke-width="3" stroke-linecap="round"/>
      </pattern>
      <pattern id="basalt" width="104" height="75" patternUnits="userSpaceOnUse">
        <rect width="104" height="75" fill="#365568"/>
        <path fill="#223d50" d="M0 0h13l-3 75H0ZM46 0h23l-6 75H42ZM91 0h13v75H87Z"/>
        <path fill="#567283" d="M13 0h9l-6 75h-6ZM69 0h12l-7 75H63Z"/>
      </pattern>
    </defs>
    <g stroke-linejoin="round" pointer-events="none">
      ${image('lighthouse',lights[index])}
      ${image('rocks',rocks[index])}
      <g transform="translate(0 21)">
        <use href="#shore" stroke="#51d6c4" stroke-width="64" opacity=".54"/>
        <use href="#shore" stroke="#dbfff1" stroke-width="57" stroke-dasharray="10 6 50 14 23 8 4 12"/>
        <use href="#shore" stroke="#88e6d4" stroke-width="50"/>
        <use href="#shore" stroke="#f3ffed" stroke-width="42"/>
        <use href="#shore" stroke="${ink}" stroke-width="35"/>
        <use href="#shore" stroke="url(#basalt)" stroke-width="27" fill="url(#basalt)"/>
      </g>
      <use href="#shore" transform="translate(0 7)" stroke="${ink}" stroke-width="34"/>
      <use href="#shore" transform="translate(0 6)" stroke="#ac6232" stroke-width="26"/>
      <use href="#shore" stroke="${ink}" stroke-width="33"/>
      <use href="#shore" stroke="#ffd76b" stroke-width="26"/>
      <use href="#shore" stroke="#b97733" stroke-width="25" stroke-dasharray="2 42"/>
      <use href="#shore" stroke="#e5a544" stroke-width="17"/>
      <use href="#shore" stroke="#fff09b" stroke-width="11"/>
      <use href="#shore" stroke="${ink}" stroke-width="6"/>
      <use href="#shore" fill="url(#lawn)" stroke="#366e3a" stroke-opacity=".44" stroke-width="12" paint-order="fill"/>
      <g transform="translate(${tx} ${ty})" fill="none" stroke="${cream}">
        <circle r="23" stroke-width="3" stroke-dasharray="5 4"/>
        <circle r="16" stroke-width="2" fill="#4e933e"/>
      </g>
      ${(hole.sand || []).map(bunker).join('')}
      ${(hole.bars || []).map(rail).join('')}
      ${(hole.pegs || []).map(bumper).join('')}
    </g>
    <g stroke-linejoin="round">${pin(hole.cup,index+1)}</g>`;
  };
})();
