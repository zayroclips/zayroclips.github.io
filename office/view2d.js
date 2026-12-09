/* ZAYRO CLIPS — Virtual Office · 2D floor plan */
(function () {
  'use strict';
  var C = window.OfficeCore;
  function S() { return C.state; }
  function esc(s) { return C.esc(s); }

  function render() {
    var host = document.getElementById('plan2d');
    if (!host) return;
    var html = '<div class="plan-head"><h3>لوحة 2D — نفس المكتب</h3><span>' + S().people.length + ' عضو · ' + S().departments.length + ' أقسام</span></div>';
    html += '<div class="plan-grid">';
    html += '<div class="plan-reception">' +
      block('الاستقبال', 'Reception', '#68e4ed', '', 'data-kind="reception"', 'المدخل · التسليمات المستنية مراجعة') +
      block('غرفة الاجتماعات', 'Meeting room', '#8b7bff', '', 'data-kind="meeting"', 'اجتماعات وملاحظات') +
      block('لوحة المهام', 'Task board', '#ff4d9d', '', 'data-kind="board"', 'كل المهام بحالاتها') +
      '</div>';
    S().departments.forEach(function (d) {
      var ppl = C.peopleOf(d.id);
      var open = S().tasks.filter(function (t) { return t.dept === d.id && t.status !== 'done'; }).length;
      var chips = ppl.map(function (p) {
        return '<span class="pb-person" data-person="' + esc(p.id) + '"><i style="background:' + esc(C.AVAIL[p.availability].color) + '"></i>' + esc(p.name) + '</span>';
      }).join('') || '<span class="muted">مفيش أعضاء</span>';
      html += '<div class="plan-block" style="--dept-color:' + esc(d.color) + '" data-kind="dept" data-id="' + esc(d.id) + '">' +
        '<h4>' + esc(d.name) + '</h4><div class="pb-en">' + esc(d.nameEn) + ' · ' + open + ' مهمة مفتوحة</div>' +
        '<div class="pb-people">' + chips + '</div></div>';
    });
    html += '</div>';
    host.innerHTML = html;
  }

  function block(name, en, color, extra, attrs, desc) {
    return '<div class="plan-block" style="--dept-color:' + color + '" ' + attrs + '>' +
      '<h4>' + esc(name) + '</h4><div class="pb-en">' + esc(en) + '</div>' +
      '<div class="muted" style="font-size:11px">' + esc(desc) + '</div>' + extra + '</div>';
  }

  window.Office2D = { render: render };
})();
