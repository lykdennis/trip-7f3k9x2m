/* 資料層。
   Phase 1：DemoStore —— localStorage + 假學生，俾 Dennis 試 UI 同計數。
   Phase 2：SupabaseStore —— 老師登入後讀寫自己嘅 students/lessons/settlements，
            學生版用 anon key call RPC get_student_view(token) 攞公開 payload。
            介面同 DemoStore 一樣（load/save 成個 state），app.js 唔使改。
   注意：demo 入面 token 係明文存 localStorage，純粹試用；
        真版資料庫只存 token 嘅 SHA-256 hash（見 supabase/schema.sql）。 */
(function (root) {
  'use strict';
  var KEY = 'guitar-attendance-demo-v3';

  function fmtLocal(t) {
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' +
      String(t.getDate()).padStart(2, '0');
  }
  function d(offsetDays) {
    var t = new Date(); t.setDate(t.getDate() + offsetDays);
    return fmtLocal(t);
  }
  function md(monthOffset, day) {
    var t = new Date(); t.setDate(1); t.setMonth(t.getMonth() + monthOffset);
    var last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
    t.setDate(Math.min(day, last));
    return fmtLocal(t);
  }
  function ym(monthOffset) { return md(monthOffset, 1).slice(0, 7); }
  function uid(p) { return p + Math.random().toString(36).slice(2, 9); }
  function lesson(studentId, date, start, end, status, extra) {
    var l = { id: uid('l'), studentId: studentId, date: date, start: start, end: end, status: status };
    if (extra) Object.assign(l, extra);
    return l;
  }

  function seed() {
    var students = [
      { id: 's-ming', name: '阿明（示範）', type: 'term', defaultDuration: 45,
        feePerLesson: 350, feeRemarks: '示範備註：一期 $1400', token: 'demo-ming',
        linkEnabled: true, archived: false, initialMakeupMinutes: 0, initialCarry: 0 },
      { id: 's-mei', name: '小美（示範）', type: 'monthly', defaultDuration: 60,
        feePerLesson: 400, feeRemarks: '示範備註：按月預收', token: 'demo-mei',
        linkEnabled: true, archived: false, initialMakeupMinutes: 0, initialCarry: 0 },
      { id: 's-group', name: '星期六小組（示範）', type: 'group', defaultDuration: 60,
        feePerLesson: null, feeRemarks: '示範備註：按月同負責人結算', token: 'demo-group',
        linkEnabled: true, archived: false, initialMakeupMinutes: 0, initialCarry: 0 }
    ];
    var lessons = [];

    // 阿明（按期）：第 1、2 期已完成，第 3 期已上 3 堂，今日係第 3 期第 4 堂，
    // 要收第 4 期學費；第 3 期第 2 堂拆開補時，尚欠補 30 分鐘。
    for (var i = 0; i < 11; i++) {
      var st = 'completed', extra = null, end = '16:45';
      if (i === 9) { st = 'makeup_pending'; extra = { makeupMinutes: 45 }; }
      if (i === 10) { extra = { makeupTagMinutes: 15 }; end = '17:00'; }
      lessons.push(lesson('s-ming', d(-77 + i * 7), '16:00', end, st, extra));
    }
    lessons.push(lesson('s-ming', d(0), '16:00', '17:00', 'scheduled', { makeupTagMinutes: 15 }));
    lessons.push(lesson('s-ming', d(7), '16:00', '16:45', 'scheduled', { makeupTagMinutes: 15 }));

    // 小美（按月）：而家第 3 個月。
    // 第 1 個月預繳 4、上 3、撥 1；第 2 個月排 4、扣撥堂只交 3、上 3 再撥 1；
    // 第 3 個月排 5、扣撥堂需交 4（未交），已上 2、撥走 1、仲有 2 堂未上。
    [[-2, [3, 10, 24], [17]], [-1, [3, 10, 24], [17]], [0, [3, 10], [17]]].forEach(function (row) {
      row[1].forEach(function (day) {
        lessons.push(lesson('s-mei', md(row[0], day), '19:00', '20:00', 'completed'));
      });
      row[2].forEach(function (day) {
        lessons.push(lesson('s-mei', md(row[0], day), '19:00', '20:00', 'carried'));
      });
    });
    lessons.push(lesson('s-mei', md(0, 26), '19:00', '20:00', 'scheduled'));
    lessons.push(lesson('s-mei', md(0, 30), '19:00', '20:00', 'scheduled'));

    // 星期六小組：上咗 3 個月堂（4 堂、5 堂、今個月暫時 3 堂），下一堂已約。
    [[-2, [7, 14, 21, 28]], [-1, [4, 11, 18, 25, 28]], [0, [6, 13, 20]]].forEach(function (row) {
      row[1].forEach(function (day) {
        lessons.push(lesson('s-group', md(row[0], day), '14:00', '15:00', 'completed'));
      });
    });
    lessons.push(lesson('s-group', md(0, 27), '14:00', '15:00', 'scheduled'));

    var settlements = [
      { id: uid('p'), studentId: 's-ming', kind: 'term', period: '2', dueLessons: 4, paid: true, paidDate: d(-56), locked: true },
      { id: uid('p'), studentId: 's-ming', kind: 'term', period: '3', dueLessons: 4, paid: true, paidDate: d(-28), locked: true },
      { id: uid('p'), studentId: 's-mei', kind: 'month', period: ym(-2), dueLessons: 4, carryApplied: 0, paid: true, paidDate: md(-2, 1), locked: true },
      { id: uid('p'), studentId: 's-mei', kind: 'month', period: ym(-1), dueLessons: 3, carryApplied: 1, paid: true, paidDate: md(-1, 1), locked: true },
      { id: uid('p'), studentId: 's-mei', kind: 'month', period: ym(0), dueLessons: 4, carryApplied: 1, paid: false, paidDate: null, locked: false }
    ];
    return {
      students: students, lessons: lessons, settlements: settlements,
      settings: { paymentLink: 'https://example.invalid/payme-demo' }
    };
  }

  var DemoStore = {
    mode: 'demo',
    load: function () {
      try {
        var raw = localStorage.getItem(KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) { /* fall through to seed */ }
      var s = seed(); this.save(s); return s;
    },
    save: function (state) {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    },
    reset: function () { var s = seed(); this.save(s); return s; }
  };

  /* Phase 2 佔位：config 填咗 Supabase 之後喺度實作。
     學生版：POST {supabaseUrl}/rest/v1/rpc/get_student_view  body {p_token}
             headers apikey + Authorization Bearer anon key → 回公開 payload。
     老師版：Supabase Auth 登入後，用同一 anon key + 用戶 JWT 讀寫
             students / lessons / settlements / settings（RLS 只俾 owner）。 */
  var SupabaseStore = {
    mode: 'supabase',
    load: function () { throw new Error('Supabase 模式未實作（phase 2）'); },
    save: function () { throw new Error('Supabase 模式未實作（phase 2）'); }
  };

  root.DataLayer = (window.APP_CONFIG && window.APP_CONFIG.supabaseUrl) ? SupabaseStore : DemoStore;
  root.DataLayer.uid = uid;
})(window);
