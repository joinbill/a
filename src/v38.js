/* ===== 第十六轮（v38）：招聘卡到处一个样 ===== */
/* 1) 标题永远是“岗位 · 招 N 人”，地区放在下面一小行（原文里已经写了地区就不重复）
   2) 原文很长时只露前 8 行，卡片里就有“展开全文 / 收起”，不用到别处去看
   3) 企业自己的卡，标题右边有“编辑”，直接改，不用进设置
   4) 停招的招聘展开后，“已停招 · 收起 ▴ / 重新招”贴在这张卡的最上面，和内容是一个整体 */
const PX_CLAMP_CH = 150, PX_CLAMP_LN = 7;
(function () {
  const pi1 = postInner;
  postInner = function (o, opt) {
    let h = pi1.apply(this, arguments);
    if (typeof h !== 'string' || !o) return h;
    opt = opt || {};
    const ar = areaOf(o), full = String(postOf(o) || '');
    const edit = opt.edit && canPostPub(o.id) ? `<button type="button" class="lnk fpedit" data-a="openEdit" data-arg="${esc(o.id)}">编辑</button>` : '';
    h = h.replace(/<div class="fph"><b>[^<]*<\/b>([\s\S]*?)<\/span><\/div>/, (m, mid) =>
      `<div class="fph"><b>${esc(o.title)} · 招 ${o.qty} 人</b>${mid}${edit}</span></div>${ar && !full.includes(ar) ? `<div class="fpa">${esc(ar)}</div>` : ''}`);
    if (!opt.full) h = h.replace(/<div class="fpx">([\s\S]*?)<\/div>/, (m, t) => {
      if (t.length <= PX_CLAMP_CH && t.split('\n').length <= PX_CLAMP_LN) return m;
      const open = !!(ui.pOpen && ui.pOpen[o.id]);
      return `<div class="fpx${open ? '' : ' clamp'}">${t}</div><button type="button" class="lnk fpm" data-a="pxToggle" data-arg="${esc(o.id)}">${open ? '收起 ▴' : '展开全文 ▾'}</button>`;
    });
    return h;
  };
})();
Object.assign(ACT, {
  pxToggle: id => { ui.pOpen = ui.pOpen || {}; ui.pOpen[id] = !ui.pOpen[id]; render(); }
});
