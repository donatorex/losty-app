export const POSTER_CSS = `
@font-face{
  font-family:"Oswald";
  src:url("__POSTER_FONT__") format("truetype");
  font-weight:200 700;
  font-style:normal;
  font-display:block;
}
:root{
  --brand:#F66C46;
  --ink:#1B1A17;
  --paper:#FFFFFF;
  --line:#E4DED4;
  --muted:#6E675C;
  --poster-w:793.7px;
  --poster-h:1122.5px;
  --frame:40px;
  --poster-pad-x:24px;
  --poster-pad-top:24px;
  --poster-pad-bottom:14px;
  --headline-size:85px;
}
*{box-sizing:border-box}
html,body{
  margin:0;
  padding:0;
  width:793.7px;
  height:1122.5px;
  overflow:hidden;
  background:#fff;
  -webkit-font-smoothing:antialiased;
}
.poster{
  width:var(--poster-w);
  height:var(--poster-h);
  position:relative;
  background:repeating-linear-gradient(-45deg,var(--ink) 0 14px,var(--brand) 14px 31px);
  font-family:"Oswald","Arial Narrow",Arial,sans-serif;
  color:var(--ink);
  -webkit-print-color-adjust:exact;
  print-color-adjust:exact;
}
.sheet{
  position:absolute;
  inset:var(--frame);
  background:var(--paper);
  color:var(--ink);
  padding:var(--poster-pad-top) var(--poster-pad-x) var(--poster-pad-bottom);
  display:flex;
  flex-direction:column;
  overflow:hidden;
  isolation:isolate;
}
.brand-row{
  flex:0 0 auto;
  display:flex;
  align-items:flex-start;
  justify-content:space-between;
  gap:12px;
}
.brand-lockup{display:flex;flex-direction:column;align-items:flex-start}
.logo{display:block;height:52px;width:auto}
.tagline{
  margin:0;
  font-size:24px;
  line-height:1.2;
  font-weight:500;
  letter-spacing:.2px;
  color:var(--ink);
}
.headline{
  flex:0 0 auto;
  margin:16px 0 0;
  font-size:var(--headline-size);
  line-height:.98;
  font-weight:700;
  letter-spacing:.5px;
  text-transform:uppercase;
  white-space:nowrap;
  text-align:left;
  color:var(--ink);
}
.poster-content{
  flex:1 1 0;
  min-height:0;
  margin-top:12px;
  position:relative;
  white-space:pre;
}
.poster-content *{position:absolute}
.paw{z-index:-1;opacity:.075;pointer-events:none}
.photo,.map,.cta{overflow:hidden;border-radius:13px}
.photo{background:#eee}
.map{background:#EFE9DD}
.photo img{position:absolute;width:100%;height:100%;inset:0;object-fit:cover}
.map-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center}
.map .pin{position:absolute;left:50%;top:50%;width:34px;height:44px;transform:translate(-50%,-100%)}
.map .pin svg{position:static;display:block;width:100%;height:100%}
.map .map-attribution{position:absolute;right:4px;bottom:4px;padding:1px 4px;border-radius:3px;background:rgba(255,255,255,.82);font-size:8px;line-height:1.2;font-weight:500;color:var(--ink);white-space:nowrap;letter-spacing:0}
.fact{box-shadow:inset 0 -1.6px var(--line)}
.reward{background:var(--brand);font-weight:700;border-radius:9px}
.fact:has(+.reward){box-shadow:none}
.cta{
  background:var(--ink);
  color:white;
  display:flex;
  align-items:flex-start;
  justify-content:center;
  flex-direction:column;
  padding-left:17px;
  gap:13px;
}
.cta b,.cta small{position:static}
.cta b{font-size:36px;line-height:1.1}
.cta small{color:inherit;font-size:19px;line-height:1.25;font-weight:400;max-width:160px;white-space:pre-line}
.cta svg{
  position:absolute;
  left:177px;
  top:calc(50% + 4px);
  width:52px;
  height:44px;
  stroke:var(--brand);
  fill:none;
  stroke-width:7;
  stroke-linecap:round;
  stroke-linejoin:round;
}
.qr{border-radius:7px}
.contacts{font-weight:600}
.contact svg{
  position:static;
  background:var(--ink);
  border-radius:50%;
  padding:15%;
  fill:white;
  width:100%;
  height:100%;
}
`;

export const POSTER_RUNTIME_JS = `
(function () {
  'use strict';
  var data = window.__POSTER_DATA__;
  var assets = window.__POSTER_ASSETS__;
  var icons = {
    phone: 'M6 2L2 5Q1 17 19 22L22 18L16 14L13 16L8 11L10 8Z',
    whatsapp: 'M2 22l1.5-5a10 10 0 1 1 4 4ZM5 19l3-.8a8 8 0 1 0-2-2ZM8 7q-3 4 5 10q4 2 5-2l-4-2-1 2-4-4 2-1-1-3Z',
    telegram: 'M1 11L23 2L19 22L11 16L19 7L8 15Z'
  };
  var CTA_TEXT = 'Откройте объявление\\nв Losty';
  var MAP_ATTRIBUTION = '© MapTiler © OpenStreetMap contributors';
  var PIN_SVG = '<svg viewBox="0 0 24 31" xmlns="http://www.w3.org/2000/svg"><path d="M12 1.5C6.2 1.5 1.5 6 1.5 11.6 1.5 19 12 31 12 31s10.5-12 10.5-19.4C22.5 6 17.8 1.5 12 1.5Z" fill="#F66C46" stroke="#1B1A17" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="11.6" r="4" fill="#FFFFFF" stroke="#1B1A17" stroke-width="1.8"/></svg>';
  var ctx = document.createElement('canvas').getContext('2d');

  function post(message) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify(message));
    }
  }

  function svgUri(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function measure(text, size, weight) {
    ctx.font = weight + ' ' + size + 'px Oswald, "Arial Narrow", Arial, sans-serif';
    return ctx.measureText(text).width;
  }

  function node(tag, parent, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    parent.appendChild(el);
    return el;
  }

  function box(parent, cls, rect, tag) {
    var el = node(tag || 'div', parent, cls);
    el.style.position = 'absolute';
    el.style.left = rect.x + 'px';
    el.style.top = rect.y + 'px';
    el.style.width = rect.w + 'px';
    el.style.height = rect.h + 'px';
    return el;
  }

  function render(result) {
    document.getElementById('posterTitle').textContent = result.title;
    var root = document.getElementById('posterContent');
    root.replaceChildren();

    var paws = [
      [576, -197, 70, 18],
      [480, -161, 54, -8],
      [599, -6, 55, 4],
      [491, 73, 77, -27],
      [579, 189, 64, -4],
      [448, 314, 74, -29],
      [584, 388, 56, 3]
    ];
    for (var i = 0; i < paws.length; i++) {
      var p = paws[i];
      var paw = node('img', root, 'paw');
      paw.src = svgUri(assets.paw);
      paw.alt = '';
      paw.style.position = 'absolute';
      paw.style.left = p[0] + 'px';
      paw.style.top = p[1] + 'px';
      paw.style.width = p[2] + 'px';
      paw.style.transform = 'rotate(' + p[3] + 'deg)';
    }

    var photo = box(root, 'photo', result.photo);
    var img = node('img', photo);
    img.src = result.photo.src;
    img.alt = '';
    img.style.position = 'absolute';
    img.style.objectFit = result.photo.fit;
    img.style.objectPosition = result.photo.focusX + '% 50%';

    for (var r = 0; r < result.facts.rows.length; r++) {
      var row = result.facts.rows[r];
      var block = box(root, row.reward ? 'reward' : 'fact', row);
      block.style.fontSize = result.facts.size + 'px';
      block.style.lineHeight = row.line + 'px';
      for (var c = 0; c < row.cells.length; c++) {
        var cell = row.cells[c];
        var top = (row.h - row.line * row.n) / 2 - 1;
        var label = node('b', block, 'run', cell.label);
        label.style.position = 'absolute';
        label.style.left = cell.offset + 'px';
        label.style.top = top + 'px';
        for (var v = 0; v < cell.values.length; v++) {
          var value = node('span', block, 'run', cell.values[v]);
          value.style.position = 'absolute';
          value.style.left = (cell.offset + (v ? 0 : cell.lead)) + 'px';
          value.style.top = (top + v * row.line) + 'px';
        }
      }
    }

    var map = box(root, 'map', result.map);
    var mapImage = node('img', map, 'map-image');
    mapImage.src = data.mapImage;
    mapImage.alt = '';
    mapImage.style.position = 'absolute';
    mapImage.style.left = '0px';
    mapImage.style.top = '0px';
    mapImage.style.width = '100%';
    mapImage.style.height = '100%';
    mapImage.style.objectFit = 'cover';
    mapImage.style.objectPosition = 'center';
    var pin = document.createElement('div');
    pin.className = 'pin';
    pin.style.position = 'absolute';
    pin.style.left = '50%';
    pin.style.top = '50%';
    pin.style.width = '34px';
    pin.style.height = '44px';
    pin.style.transform = 'translate(-50%, -100%)';
    pin.innerHTML = PIN_SVG;
    map.appendChild(pin);
    var attribution = document.createElement('div');
    attribution.className = 'map-attribution';
    attribution.style.position = 'absolute';
    attribution.textContent = MAP_ATTRIBUTION;
    map.appendChild(attribution);

    var cta = box(root, 'cta', result.cta);
    var ctaTitle = node('b', cta, '', result.cta.title);
    var ctaText = node('small', cta, '', CTA_TEXT);
    cta.insertAdjacentHTML('beforeend', assets.arrowSvg);

    var qr = box(root, 'qr', result.qr, 'img');
    qr.src = svgUri(assets.qr);
    qr.alt = '';

    if (result.contacts.h) {
      for (var ci = 0; ci < result.contacts.items.length; ci++) {
        var contact = result.contacts.items[ci];
        var item = box(root, 'contact', {
          x: result.contacts.x + contact.x,
          y: result.contacts.y + contact.y + 8,
          w: contact.w,
          h: contact.h
        });
        item.style.display = 'flex';
        item.style.alignItems = 'flex-start';
        item.style.fontSize = result.contacts.size + 'px';
        item.style.fontWeight = '600';
        item.style.lineHeight = contact.line + 'px';
        var badge = document.createElement('div');
        badge.className = 'badge';
        badge.style.position = 'static';
        badge.style.flex = '0 0 auto';
        badge.style.width = (contact.line - 4) + 'px';
        badge.style.height = (contact.line - 4) + 'px';
        badge.style.marginTop = '2px';
        badge.innerHTML = '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + icons[contact.icon] + '"/></svg>';
        item.appendChild(badge);
        var text = document.createElement('div');
        text.className = 'run';
        text.textContent = contact.lines.join('\\n');
        text.style.position = 'static';
        text.style.marginLeft = '12px';
        text.style.whiteSpace = 'pre';
        text.style.lineHeight = contact.line + 'px';
        item.appendChild(text);
      }
    }
  }

  function buildStaticHtml() {
    var style = document.querySelector('style').outerHTML;
    var poster = document.querySelector('.poster').outerHTML;
    var printStyle = '<style>' +
      'html,body{width:744.1px!important;height:1052.36px!important;overflow:hidden!important;margin:0!important;padding:0!important;background:#fff!important}' +
      '.print-root{position:relative;width:744.1px;height:1052.36px;overflow:hidden;background:#fff}' +
      '.print-root .poster{position:absolute!important;left:0!important;top:0!important;width:793.7px!important;height:1122.5px!important;transform:scale(0.9375)!important;transform-origin:top left!important;box-shadow:none!important}' +
      '</style>';
    return '<!doctype html><html lang="ru"><head><meta charset="utf-8">' + style + printStyle + '</head><body><div class="print-root">' + poster + '</div></body></html>';
  }

  window.__posterGetHtml = function () {
    post({ type: 'html', html: buildStaticHtml() });
  };

  function waitForImages() {
    var images = Array.prototype.slice.call(document.images);
    var loaded = images.map(function (img) {
      if (img.complete && img.naturalWidth) return Promise.resolve();
      return new Promise(function (resolve) {
        img.onload = resolve;
        img.onerror = resolve;
      });
    });
    return Promise.all(loaded).then(function () {
      return Promise.all(images.map(function (img) {
        return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      }));
    });
  }

  async function boot() {
    try {
      var fontLoads = [400, 600, 700].map(function (weight) {
        return document.fonts.load(weight + ' 20px Oswald', 'Проверка ПРОПАЛА СОБАКА');
      });
      await Promise.all(fontLoads);
      await document.fonts.ready;

      var result = PosterLayout.layout(data, measure);
      render(result);
      await waitForImages();
      await new Promise(function (resolve) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            setTimeout(resolve, 60);
          });
        });
      });
      post({
        type: 'ready',
        layoutType: result.type,
        factsSize: result.facts.size,
        contactsSize: result.contacts.size
      });
    } catch (error) {
      post({
        type: 'error',
        message: error && error.message ? error.message : 'Poster layout failed'
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
`;
