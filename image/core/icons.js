/* Icon resolution. Specs look like "aws:ec2", "brand:docker", "ui:check" or a bare keyword.
   window.ICONS is a { "<set>:<name>": "<svg markup>" } map the renderer inlines at build time —
   nothing is fetched at render time, so a render is deterministic and works offline. */
(function () {
  const M = window.ICONS || {};
  /* keyword → icon, for specs the spec author did not pin explicitly */
  const GUESS = [
    [/\bec2\b|instance|virtual server|compute/i, 'aws:ec2'],
    [/\bebs\b|volume/i, 'aws:ebs'],
    [/\brds\b|database|postgres|mysql/i, 'aws:rds'],
    [/nat ?gateway/i, 'aws:nat-gateway'],
    [/internet ?gateway/i, 'aws:internet-gateway'],
    [/\bvpc\b|subnet/i, 'aws:vpc'],
    [/\bs3\b|bucket|object storage/i, 'aws:s3'],
    [/cost|billing|invoice|spend/i, 'aws:billing'],
    [/docker|container/i, 'brand:docker'],
    [/python/i, 'brand:python'],
    [/\bgit\b/i, 'brand:git'],
    [/nginx/i, 'brand:nginx'],
    [/linux|ubuntu/i, 'brand:ubuntu'],
  ];
  /* AWS service category tints, matching the real console */
  const TINT = {
    'aws:ec2': 'compute', 'aws:ec2-instance': 'compute', 'aws:ebs': 'storage', 'aws:ebs-volume': 'storage',
    'aws:s3': 'storage', 'aws:rds': 'database', 'aws:nat-gateway': 'network', 'aws:vpc': 'network',
    'aws:internet-gateway': 'network', 'aws:billing': 'mgmt', 'aws:cost-explorer': 'mgmt',
  };
  function resolve(spec, text) {
    if (spec && M[spec]) return spec;
    if (spec && spec.indexOf(':') < 0) {                       // bare name: try each set
      for (const s of ['aws', 'brand', 'ui']) if (M[s + ':' + spec]) return s + ':' + spec;
    }
    const hay = [spec, text].filter(Boolean).join(' ');
    for (const [re, id] of GUESS) if (re.test(hay) && M[id]) return id;
    return null;
  }
  window.icon = function (spec, text) {
    const id = resolve(spec, text);
    return id ? M[id] : '';
  };
  window.iconTint = function (spec, text, fallback) {
    const id = resolve(spec, text);
    const cat = id && TINT[id];
    return cat ? 'var(--aws-' + cat + ')' : (fallback || 'var(--c-brand)');
  };
  window.hasIcon = (spec, text) => !!resolve(spec, text);
  /* The mark's own brand colour, lifted only as far as this ground needs to keep it visible.
     3:1, not 4.5:1 — a logo is a graphic, and WCAG's non-text floor is the right one. Holding a logo
     to the text ratio would wash Django's #092E20 and Express's #0A0A0A past the point where they are
     still recognisably those marks. Nothing recorded (our own mark, or one pulled with --url after a
     trademark removal) returns null and the caller keeps the brand tint. */
  window.iconHex = function (spec, text) {
    const id = resolve(spec, text);
    const hex = id && (window.ICON_HEX || {})[id];
    if (!hex) return null;
    const S = window.STYLE;
    if (!S || !S.readable) return hex;
    /* Lift against the CARD, not the page. A mark almost always sits inside a card, and on dark stock
       the card is the lighter of the two — so lifting against the page cleared 3:1 on a surface the
       mark was never drawn on and left Socket.IO's near-black at 2.5:1 where it actually sat. The
       card is the stricter target and it also covers the header, which is on the page. */
    const cs = getComputedStyle(document.getElementById('stage'));
    const ground = (cs.getPropertyValue('--c-card').trim() || cs.getPropertyValue('--c-page').trim());
    return ground ? S.readable(hex, ground, 3) : hex;
  };
  /* true when the icon already draws its own coloured background square — it IS the tile */
  window.iconBleeds = function (spec, text) {
    const id = resolve(spec, text);
    return !!(id && (window.ICON_BLEED || {})[id]);
  };
})();
