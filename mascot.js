// The Balearic lizard. All parts stay inline for the kit's icon and costume tools.
(function (root) {
  const NAME = 'Sargui',
    POSES = ['idle', 'cheer'];
  const ink = '#14383b',
    skin = '#63c594';
  function face(happy) {
    return `<path fill="${skin}" d="M22 78C13 39 44 14 74 31Q92 27 106 31C142 13 171 45 158 80C181 128 9 140 22 78Z"/>
    <path fill="#fff1b7" stroke="none" d="M23 84 Q89 67 158 84 C163 124 23 128 23 84"/>
    <g fill="#217469" stroke="none"><path d="M24 50Q47 27 76 48Q40 40 22 72M155 51Q133 27 104 48Q141 40 158 72"/>
    <circle cx="89" cy="47" r="5"/><circle cx="79" cy="40" r="3"/><circle cx="100" cy="39" r="3"/></g>
    <g class="mascot-eyes" fill="#fffcdf">${[54, 126].map((x) => `<ellipse cx="${x}" cy="64" rx="21" ry="23"/>`).join('')}
    <g class="mascot-pupils" stroke="none">${[56, 124].map((x) => `<ellipse cx="${x}" cy="66" rx="14" ry="17" fill="${ink}"/><circle cx="${x - 4}" cy="59" r="5" fill="white"/><circle cx="${x + 5}" cy="72" r="2" fill="#8ae5df"/>`).join('')}</g></g>
    <g stroke="none" fill="#fa9873"><ellipse cx="43" cy="91" rx="10" ry="5"/><ellipse cx="137" cy="91" rx="10" ry="5"/></g>
    <path d="M84 79h.5M96 79h.5"/><g class="mascot-mouth">${happy ? '<path fill="#953e44" d="M70 89Q90 96 110 89Q91 123 70 89Z"/><path stroke="#ff9782" d="M85 101q5 -4 10 0"/>' : '<path fill="none" d="M72 92q18 14 36 0"/>'}</g>`;
  }
  function draw(pose, headOnly) {
    if (!POSES.includes(pose)) pose = 'idle';
    const happy = pose === 'cheer';
    const arm = happy
      ? 'M113 134Q143 140 163 106M163 106l-5 -14M163 106l10 -12M163 106l16 -1'
      : 'M110 135Q134 158 145 135M145 135l-3 -12M145 135l9 -12M145 135l14 -1';
    const limbs =
      'M68 134Q46 158 32 128M32 128l-12 -4M32 128l-2 -13M32 128l9 -11M70 171L53 190l-16 3M53 190l-9 10M53 190l4 10M110 171l12 20 17 2M122 191l9 9M122 191l-4 9 ' +
      arm;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${headOnly ? '14 -5 152 152' : '0 0 200 220'}" class="mascot-svg pose-${pose}" role="img" aria-label="${NAME}">
    <g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="${skin}" class="mascot-body">
    ${
      headOnly
        ? ''
        : `<ellipse class="mascot-deco mascot-shadow" cx="98" cy="207" rx="66" ry="6" stroke="none" fill="${ink}" opacity=".16"/>
    <path d="M98 154C164 209 194 155 175 144Q164 138 164 152C151 119 207 124 195 163Q183 208 95 181Z"/>
    <path d="M151 176l3 11M171 169l6 9M180 156l10 3" stroke="#217469" stroke-width="7"/>
    <path d="${limbs}" fill="none" stroke-width="16"/><path d="${limbs}" fill="none" stroke="${skin}" stroke-width="8"/>
    <path d="M68 98Q43 141 61 171C71 189 109 189 119 171Q137 139 112 98Z"/>
    <ellipse cx="90" cy="146" rx="22" ry="31" fill="#fff1b7" stroke="none"/>
    <g fill="#66e3fb" stroke-width="2.5"><circle cx="62" cy="145" r="5"/><circle cx="118" cy="145" r="5"/><circle cx="64" cy="159" r="4"/><circle cx="116" cy="159" r="4"/></g>
    <path fill="#f87638" d="M59 106Q90 120 122 106L117 122L91 136L62 122Z"/><path fill="#ffbd46" d="M117 115q24 -12 23 3l-5 14 -19 -10Z"/>`
    }
    ${face(happy)}</g></svg>`;
  }
  const api = { NAME, POSES, svg: (p) => draw(p, false), head: (p) => draw(p, true) };
  if (typeof module === 'object') module.exports = api;
  else root.Mascot = api;
})(globalThis);
