/* ============================================================================================
   SIC advice lines (v0.10.0): short, practical lines for the rest-over screen.

   Every line is SIC's own wording of an idea that was checked against the title it is credited to
   ("Inspired by <title>"): nothing is quoted or copied, and the titles are exactly the ones in the
   References list (Settings > About > References).  Lines are general training, recovery and food tips,
   not medical advice, and the conservative ones (pain, chest symptoms, food) are kept that way on purpose.

   They sit next to the motivation lines and the quotes ("Mix of all": about one message in three),
   can be picked on their own (Settings > Sound & alerts > Rest-over message), and can be switched off completely
   in Settings > Sound & alerts > Advice tips (v0.12.0: they used to have a group in Extras & More too; they now live only with the alerts).
   ============================================================================================ */
(function () {
  'use strict';
  var SIC = window.SIC;
  if (!SIC || !SIC.msgs || !SIC.settings) return;
  var h = SIC.h;

  // key -> the exact title used in the References list (the test suite checks they still match it)
  var T = {
    bls: 'Bigger Leaner Stronger (4th ed.)',
    bls5: 'Bigger Leaner Stronger 5-Day Routine',
    tls: 'Thinner Leaner Stronger',
    pyr: 'The Muscle & Strength Pyramid: Training (2nd ed.)',
    ss: 'Starting Strength: Basic Barbell Training (3rd ed.)',
    abg: 'The Absolute Beginner\'s Game Plan for the Gym',
    fse: 'Fitness Science Explained',
    mm: 'Muscle Myths: 50 Health & Fitness Mistakes You Don\'t Know You\'re Making',
    m12: '12 Health & Fitness Mistakes You Don\'t Know You\'re Making',
    ffd: 'Fitness For Dummies (4th ed.)',
    nsca: 'Exercise Technique Manual for Resistance Training (3rd ed.)',
    ba: 'Bodybuilding Anatomy (2nd ed.)',
    bwa: 'Bodyweight Strength Training Anatomy (2nd ed.)',
    kb: 'Kettlebell Strength Training Anatomy',
    ra: 'Running Anatomy (2nd ed.)',
    cal: 'Calisthenics: The True Bodyweight Training Guide Your Body Deserves',
    sl: 'Becoming a Supple Leopard',
    edwl: 'Eat, Drink, and Weigh Less',
    edbh: 'Eat, Drink, and Be Healthy',
    sc: 'The Shredded Chef',
    fmpt: 'Free Meal Planning Tool (Google Sheets version)',
    navy: 'Guide 5: Physical Readiness Test (PRT), January 2016'
  };

  // [ title key, line ]  (no apostrophes or quotes inside the lines: they are read aloud and shown in a big font)
  var A = [
    // --- progress, rest and recovery
    ['bls', 'Add weight only after you hit the top of your rep range on your target sets. Then build the reps back up.'],
    ['bls', 'Back and leg lifts earn about three minutes of rest; shoulders and arms about two. A bit more is fine.'],
    ['bls', 'Rest means rest. Skip the extra cardio and jumping around between hard sets.'],
    ['bls', 'Every eight weeks or so, back off on purpose. Easing up keeps progress going.'],
    ['bls', 'A full range of motion builds more muscle and spreads the load across your joints.'],
    ['bls', 'Good form is three things together: a weight you can handle, full range and clean technique.'],
    ['bls', 'Stop most sets a rep or two before failure. Hard does not have to mean grinding to a halt.'],
    ['bls', 'Sharp pain mid-set means end the set. Pain is a warning, not a challenge.'],
    ['bls', 'If an exercise keeps bothering you, swap in a similar one for the same muscle.'],
    ['bls', 'Log every session: weight, reps and how it felt. A log shows what is really working.'],
    ['bls', 'Weigh in a few times a week and watch the average, not the daily swings.'],
    ['bls', 'Count the calories in your drinks too. A latte or a juice is food.'],
    ['bls', 'Cardio you enjoy beats cardio you dread. How consistently you do it matters most.'],

    ['bls5', 'A deload week is not a week off. Every lift drops to two hard sets of two reps.'],
    ['bls5', 'Start each session with its biggest lift, while you are freshest.'],

    ['tls', 'Muscle takes years to build. Lifting hard will not make you bulky by accident.'],
    ['tls', 'Cannot reach the bottom of your rep range? The weight is too heavy. Take a little off.'],
    ['tls', 'Chatting between sets can turn a 45-minute workout into a 90-minute one. Watch the clock.'],
    ['tls', 'Rest until your heart rate settles, but do not let a break drift past a few minutes.'],
    ['tls', 'More is not always better. Very long sessions can leave you drained instead of stronger.'],

    ['pyr', 'A perfect plan you cannot stick to loses to a decent plan you can.'],
    ['pyr', 'Make training realistic, enjoyable and flexible, and you will still be doing it next year.'],
    ['pyr', 'Rate a set by the reps you had left. Zero is failure; one or two is hard but controlled.'],
    ['pyr', 'Not sure how close to failure you are? Film a set and judge it afterwards, or ask a training partner.'],
    ['pyr', 'Train each muscle at least twice a week. Spread the sets out instead of cramming one day.'],
    ['pyr', 'Training is not the only stress your body counts. Bad sleep and a rough week add up too.'],

    // --- barbell basics and beginners
    ['ss', 'Squat depth first, weight second. If you cannot reach full depth with it, take some off the bar.'],
    ['ss', 'Chase real strength, not numbers you got from quarter reps.'],
    ['ss', 'Keep the bar over the middle of your foot and the lift stays balanced.'],
    ['ss', 'Early on, try to add a little weight every session, for as long as it keeps working.'],
    ['ss', 'Ego adds weight faster than form can take it. If technique slips, take some off.'],
    ['ss', 'Unless an injury stops you, learn to squat properly. It loads your whole body at once.'],

    ['abg', 'New to a lift? Start with the empty bar or a very light weight and learn the movement first.'],
    ['abg', 'Finish each set feeling you could have done one or two more clean reps.'],
    ['abg', 'Warm up with five minutes of easy movement, then a few lighter sets of your first lift.'],
    ['abg', 'Endless plans and conflicting tips pile up fast. Pick one simple routine and run it.'],
    ['abg', 'Train each muscle at least twice a week. Three full-body days is an easy way to do it.'],

    // --- thinking straight about fitness
    ['fse', 'A headline is not evidence. Look at what the study actually measured.'],
    ['fse', 'Two things moving together does not mean one causes the other.'],
    ['fse', 'One study is a clue. The weight of all the evidence is the answer.'],
    ['fse', 'A personal story is not proof. Anecdotes sit at the bottom of the evidence ladder.'],
    ['fse', 'Science moves slowly and mostly speaks in shades of grey. Be wary of anything that sounds certain.'],

    ['mm', 'A deadlift with a careful setup works the back; sloppy form is what causes trouble.'],
    ['mm', 'You cannot pick where fat comes off. Losing it overall is what reveals any one area.'],
    ['mm', 'Fat does not turn into muscle. They are separate things you gain or lose.'],
    ['mm', 'Swinging the weight lets other muscles do the work. Lift it strictly and keep the range.'],
    ['mm', 'Abs show when body fat is low enough, not just from more crunches.'],
    ['mm', 'You cannot out-train a poor diet. How you eat shapes how you look as much as how you lift.'],
    ['mm', 'Two to three hours a week of solid training can bring real results. Short sessions count.'],
    ['mm', 'Sleep is when your body does its repair work. Protect it like a workout.'],
    ['mm', 'Warm up with light sets of the lift itself, and never take warm-up sets to failure.'],
    ['mm', 'Keep sessions to about 45 to 60 minutes. Long grinds stop paying off.'],

    ['m12', 'Muscle fades slowly from your 20s onward unless you train it. Lifting is how you keep it.'],
    ['m12', 'Want a lean, athletic look? It takes some muscle, and lifting is the efficient way to build it.'],

    ['ffd', 'Warm up with three to fifteen minutes of something easy, like a slower version of what comes next.'],
    ['ffd', 'Cardio pace check: you should be able to talk but not sing. Too breathless to talk means ease off.'],
    ['ffd', 'Out of shape? Warm up longer. Early on, even easy exercise feels like hard exercise.'],
    ['ffd', 'After a layoff, start back gradually and build up slowly.'],
    ['ffd', 'Cool down after cardio with five to ten minutes of easy movement so your body can wind down.'],

    // --- technique and anatomy
    ['nsca', 'Lower the weight under control on every rep. Do not let it drop.'],
    ['nsca', 'Exhale through the hardest part of the rep and breathe in on the easier part.'],
    ['nsca', 'Start a deadlift with the bar close to your shins, and keep it close all the way up.'],
    ['nsca', 'Heavy presses and squats are safer with a spotter. Ask before you need one.'],
    ['nsca', 'Keep your heels on the floor through the lift. It helps the bar travel on a good path.'],
    ['nsca', 'On hinge lifts, lower only as far as you can keep a neutral spine.'],

    ['ba', 'On lateral raises, stop at shoulder height. Higher than that and the traps take over.'],
    ['ba', 'Seated presses are stricter than standing ones. No leg drive means the shoulders do the work.'],

    ['bwa', 'Bodyweight work leans toward pushing. Add pulling with a bar, straps or sturdy furniture.'],
    ['bwa', 'Lock your torso with your abs and glutes first, then move your limbs.'],
    ['bwa', 'Start with the simplest version of a move. Progress when it feels easy and clean.'],

    ['kb', 'Kettlebell swing: hinge your hips back first, then snap them forward. The glutes do the work.'],
    ['kb', 'Learn the hinge before you swing. The setup comes first, the snap comes second.'],
    ['kb', 'One-arm swings? Train both sides so one does not fall behind.'],

    ['ra', 'Add running distance gradually. About ten percent more a week is a sensible rule of thumb.'],
    ['ra', 'Plan lighter weeks in your running. Recovery is when your body adapts.'],
    ['ra', 'Keep early base-building runs easy. There is time to push later.'],
    ['ra', 'Keep the weekly long run to a quarter of your total running or less.'],

    ['cal', 'Do not skip steps. Earn each progression before you move to the next harder one.'],
    ['cal', 'Progress rests on three things: study the move, add difficulty gradually, and keep showing up.'],
    ['cal', 'Master the basics before the flashy moves. They take time, so do not rush them.'],
    ['cal', 'Build up to a free handstand in steps. Several solid holds against a wall come first.'],

    ['sl', 'Set your stance first: feet under your hips, squeeze your glutes, and your pelvis finds neutral.'],
    ['sl', 'Stable hips start at the feet: screw them into the floor and drive your knees out.'],
    ['sl', 'Mobility is a daily habit. A few minutes most days beats one long session now and then.'],
    ['sl', 'Brace your trunk lightly, even sitting. A neutral spine is a position you can hold anywhere.'],
    ['sl', 'Lifting a pillow off the floor takes the same awareness as lifting a bar. Set your position first.'],

    // --- food
    ['edwl', 'Aim to feel comfortably full, not stuffed. Satisfaction is part of eating well.'],
    ['edwl', 'Food should be enjoyable, not a punishment. Flavor and satisfaction keep a plan going.'],

    ['edbh', 'The more vegetables, and the wider the variety, the better.'],
    ['edbh', 'Choose whole grains over refined ones: brown rice, whole-wheat bread, oats.'],
    ['edbh', 'Water, coffee or tea beat sugary drinks. Make water your default.'],
    ['edbh', 'Use healthy plant oils like olive oil in moderation. Low fat does not automatically mean healthy.'],

    ['sc', 'People often eat more than they think. A food scale makes portions honest.'],
    ['sc', 'Batch your prep: wash, peel and chop everything at once, then cook. It saves real time.'],
    ['sc', 'No single food or trick does the work. Steady, ordinary eating does.'],

    ['fmpt', 'Plan your meals before the week starts. Food that is already decided is easy to stick with.'],

    // --- safe fitness testing
    ['navy', 'Warm up with five to ten minutes of dynamic movement. It should prime you, not tire you out.'],
    ['navy', 'Drink water before and after training. Fluids matter for safe exercise.'],
    ['navy', 'Cool down for at least five minutes. Stopping suddenly can leave you dizzy or light-headed.'],
    ['navy', 'Chest pain, shortness of breath, or pain in your arm or neck: stop and get help right away.']
  ];

  var ADVICE = A.map(function (r) { return { q: r[1], cred: T[r[0]], k: r[0] }; });
  SIC.msgs.ADVICE = ADVICE;
  SIC.msgs.adviceTitles = function () {                       // [{ key, title, lines:[..] }] in the order of the References list
    return Object.keys(T).map(function (k) {
      return { key: k, title: T[k], lines: ADVICE.filter(function (a) { return a.k === k; }).map(function (a) { return a.q; }) };
    }).filter(function (g) { return g.lines.length; });
  };
  SIC.msgs.adviceOn = function () { return SIC.cfg.get('adviceOn') !== false; };

  SIC.cfg.def('adviceOn', true);

  // ------------------------------------------------------------------ browse window
  function browse() {
    var gs = SIC.msgs.adviceTitles(), n = ADVICE.length;
    var html = '<p class="text-[11px] muted leading-snug mb-3">' + n + ' short tips in SIC\'s own words, grouped by the title that inspired them. ' +
      'They are general training, recovery and food tips, not medical advice. If something hurts, stop and ask a professional.</p>' +
      gs.map(function (g) {
        return '<div class="mb-3"><div class="sic-advh">' + h(g.title) + '</div><ul class="space-y-1.5">' +
          g.lines.map(function (t) { return '<li class="text-[11px] leading-snug">' + h(t) + '</li>'; }).join('') + '</ul></div>';
      }).join('');
    SIC.modal('sicAdvice', 'Advice tips', html, { icon: 'fa-lightbulb', z: 140 });
    SIC.openModal('sicAdvice');
  }

  // ------------------------------------------------------------------ settings (Sound & alerts, under the rest-over message)
  SIC.settings.group({ id: 'advice', page: 'sound', title: 'Advice tips', icon: 'fa-lightbulb', rows: [
    { key: 'adviceOn', type: 'toggle', label: 'Advice on the rest-over screen', def: true,
      help: 'Short training, recovery and food tips, each one marked "Inspired by" the title it came from. In "Mix of all" about one message in three is a tip. You can also pick tips only with Message after a rest, above.' },
    { id: 'adviceShow', type: 'button', label: 'Show me one', help: 'Opens the rest-over alert with a random tip.', btn: 'Show' },
    { id: 'adviceBrowse', type: 'button', label: 'Read all the tips', help: ADVICE.length + ' tips, grouped by title.', btn: 'Read' },
    { type: 'info', label: 'Not medical advice', help: 'The tips are general, and a few are cautious on purpose (pain, chest symptoms, food). They never replace a doctor, a physio or a dietitian.' }
  ] });
  SIC.settings.action('adviceBrowse', browse);
  SIC.settings.action('adviceShow', function () {
    var m = ADVICE[Math.floor(Math.random() * ADVICE.length)];
    SIC.msgs.next = m;                                         // the next rest-over message is this tip, whatever the mode is
    try { if (typeof toggleSettingsModal === 'function' && SIC.$('settingsModal') && !SIC.$('settingsModal').classList.contains('hidden')) toggleSettingsModal(); } catch (e) { SIC.err(e, 'advice preview'); }
    if (typeof triggerRestCompletionAlert === 'function') triggerRestCompletionAlert('batman');
  });

  SIC.advice = { all: function () { return ADVICE.slice(); }, titles: T, browse: browse };
})();
