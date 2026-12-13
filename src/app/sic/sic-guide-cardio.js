/* ============================================================================================
   SIC exercise guides - CARDIO families (v0.8.0): running, walking, cycling, rowing, intervals, and other steady cardio (stairs, elliptical, rope, swimming).
   Own-words instruction. These are sessions, so the sections read "Do the session" and "How hard and how long".
   ============================================================================================ */
(function (root) {
  'use strict';
  var G = root.SICGUIDE;

  G.family('run', {
    mus: { main: 'heart and lungs', helps: ['quads', 'calves', 'glutes', 'hamstrings'] },
    label: 'Running', kind: 'Cardio: steady running', motion: 'run', unit: 'session', loadH: 'How hard and how long',
    idea: 'Running is jogging at a pace that suits you. It builds your heart and lungs and the endurance of your legs. Most of your running should feel easy; hard running is for a small share of your weeks.',
    feel: 'You should feel your heart rate rise and your breathing deepen, with your legs working steadily. At an easy pace you can still talk in full sentences.',
    steps: [
      'Warm up first: walk briskly for 3 to 5 minutes and do a few easy leg swings so your muscles are ready.',
      'Start running slowly, much slower than you think you need to. At an easy pace you can speak a full sentence without gasping.',
      'Stand tall as you run, with your eyes looking ahead (not at your feet), your shoulders relaxed and your arms bent at about 90 degrees, swinging forward and back and not across your body.',
      'Take short, light steps and land under your body, not far out in front. A quick, quiet step is a good sign.',
      'If you need a break, walk for a minute or two and start again. Finish with 3 to 5 minutes of easy walking.'
    ],
    breathe: 'Breathe in a relaxed rhythm through your nose and mouth. A common pattern is to breathe in for 2 or 3 steps and out for 2 steps. If you cannot talk, slow down.',
    load: 'Run by time, not by speed. If you are new, alternate 1 minute of easy running with 2 minutes of walking and slowly build the running parts. Add no more than about 10 percent to your weekly time. Keep most runs easy.',
    i: {
      set: ['Shoes that fit well and are not worn out, clothes that you can move in, and a route that is flat and familiar if you are new.', 'Plan to warm up for 5 minutes and cool down for 5 minutes.'],
      steps: [
        'Run at an easy effort: you can talk in full sentences (about 60 to 70 percent of your maximum heart rate for most people).',
        'Keep your posture tall with a slight forward lean from the ankles, relaxed shoulders and loose hands.',
        'Land with the foot under your hips and a quick cadence (many runners settle between about 160 and 180 steps a minute; do not force it).',
        'Finish with an easy walk and a few minutes of gentle stretching if you like.'
      ],
      cues: ['Talk test', 'Tall and relaxed', 'Short, light steps', 'Easy is the goal', 'Land under your body']
    },
    a: {
      pos: 'Run tall with a slight forward lean from the ankles, the hips under the shoulders, the arms at about 90 degrees and the hands relaxed. Land close under the centre of mass; overstriding (a long reach in front of the body) adds braking and load on the joints.',
      path: 'Aim for a steady, quick cadence and a quiet footfall. Most runners find that a small increase in cadence (about 5 percent) reduces the load on the knees. Keep the head still and the gaze ahead.',
      brace: 'Breathe in a rhythm that matches your effort (for example, 3 steps in and 2 steps out). Keep the trunk lightly braced.',
      tempo: 'Distribute the effort: most weekly running at an easy, conversational pace; a smaller share at a comfortably hard "tempo" pace; and only a little very hard running. A long run builds endurance.',
      notes: [
        'Increase total weekly time slowly (about 10 percent a week), and take an easier week every third or fourth week.',
        'Running has a high impact: when you lift heavy legs the day after, keep the run easy or move it.',
        'Different surfaces (grass, trail) change the load a little; changing the route also changes it.'
      ],
      prog: 'Progress by time first, then frequency, then add a little pace work. Change one thing at a time.'
    },
    mist: [
      ['Starting too fast', 'You run out of breath in a few minutes, and the run feels bad.', 'Slow down until you can talk in full sentences.'],
      ['Overstriding', 'The foot lands far in front of you and the joints take the braking force.', 'Take shorter, quicker steps and land under your body.'],
      ['Adding too much, too soon', 'Joints and tendons need weeks to adapt, and a quick jump is a common cause of injury.', 'Add no more than about 10 percent a week.'],
      ['Running every run hard', 'You never recover and you stop improving.', 'Make most of your runs easy.'],
      ['Running through sharp pain', 'A small injury turns into a long one.', 'Stop, walk home, and rest until the pain is gone.']
    ],
    stop: ['Chest pain or pressure, a racing or uneven heartbeat, or feeling faint.', 'Sharp pain in a joint, or pain along the shin bone that gets worse as you run.', 'Heat illness signs: dizziness, confusion, nausea or stopping sweating on a hot day.'],
    by: {}
  });

  G.family('walk', {
    mus: { main: 'heart and lungs', helps: ['calves', 'quads', 'glutes'] },
    label: 'Walking', kind: 'Cardio: steady walking', motion: 'walk', unit: 'session', loadH: 'How hard and how long',
    idea: 'A brisk walk is a steady walk at a pace that raises your heart rate and breathing a little. It is gentle on the joints, easy to fit into a day, and helps recovery from lifting.',
    feel: 'You should feel warm, a little out of breath, with a steady heartbeat. You can talk, but you could not sing.',
    steps: [
      'Put on comfortable shoes and start with 3 to 5 minutes of easy walking to warm up.',
      'Walk tall, with your eyes forward, your shoulders relaxed and your arms swinging naturally from your shoulders.',
      'Speed up to a brisk pace: your steps are quick and you are a little out of breath, but you can still talk.',
      'Take natural steps and land on your heel, rolling through to push off with your toes. Do not take huge strides.',
      'Walk for the time on your plan, and finish with 3 to 5 minutes of easy walking.'
    ],
    breathe: 'Breathe in a relaxed rhythm. If you cannot talk, slow down a little.',
    load: 'Aim for 20 to 60 minutes at a pace where you could talk but not sing. Add a few minutes each week, or find a route with gentle hills for more challenge.',
    i: {
      set: ['Supportive shoes and a route that you enjoy; a hill or two adds challenge.'],
      steps: ['Warm up with an easy walk.', 'Walk briskly with a tall posture and relaxed, swinging arms.', 'Cool down with an easy walk.'],
      cues: ['Tall', 'Quick steps', 'Arms swinging', 'Talk but not sing']
    },
    a: {
      pos: 'A tall posture, a slight forward lean from the ankles, the head over the shoulders and the arms bent at about 90 degrees for a faster pace.',
      path: 'A steady cadence of about 100 to 130 steps a minute is considered brisk for most people; the heel lands first and the foot rolls through.',
      brace: 'Breathe in a relaxed rhythm; the trunk stays lightly braced.',
      tempo: 'Keep it at a steady effort. Intervals of faster and slower walking add variety.',
      notes: ['Walking after meals is a good way to help blood sugar.', 'A weighted vest (a few kilograms at most) or a hill raises the effort without running.'],
      prog: 'Increase the time first, then the pace or the hill.'
    },
    mist: [
      ['Slouching or looking at your phone', 'It rounds your upper back and slows your pace.', 'Walk tall and look ahead.'],
      ['Overstriding', 'It strains the shins and the knees.', 'Take quicker, shorter steps.']
    ],
    stop: ['Chest pain, dizziness or unusual shortness of breath.', 'Sharp pain in a joint.'],
    by: {}
  });

  G.family('bike', {
    mus: { main: 'heart and lungs', helps: ['quads', 'glutes', 'calves', 'hamstrings'] },
    label: 'Cycling', kind: 'Cardio: steady cycling', motion: 'bike', unit: 'session', loadH: 'How hard and how long',
    idea: 'Cycling is a low-impact way to build your heart and legs. It is easy on your joints, so it is a good choice on days when your legs are sore from lifting.',
    feel: 'You should feel your thighs working in a smooth, steady rhythm, with your breathing a little deeper than normal.',
    steps: [
      'Set the saddle height so that when your pedal is at the bottom, your knee is slightly bent (about 25 to 35 degrees), not locked. Your hips should not rock from side to side.',
      'Sit tall with your back long, your hands relaxed on the bars and your elbows soft.',
      'Pedal in a smooth, round motion at an easy gear, about 70 to 90 turns a minute.',
      'Keep your breathing relaxed. At an easy effort you can talk in full sentences.',
      'Finish with 3 to 5 minutes of easy spinning, and then stretch if you like.'
    ],
    breathe: 'Breathe in a relaxed rhythm. If you cannot talk, ease off the gear.',
    load: 'Use a gear that lets you pedal smoothly at a steady rate. For fitness, try 20 to 60 minutes at an effort where you can talk. Add resistance or hills for variety.',
    i: {
      set: ['Saddle height with a slight knee bend at the bottom, handlebars at a comfortable reach, and a helmet if you ride outside.'],
      steps: ['Warm up with 5 minutes of easy spinning.', 'Keep a steady cadence (about 70 to 90 rpm) at an easy to moderate effort.', 'Cool down with easy spinning.'],
      cues: ['Smooth circles', 'Relaxed shoulders', 'Steady cadence', 'Talk test']
    },
    a: {
      pos: 'A saddle that puts the knee at about 25 to 35 degrees of flexion at the bottom, the hips level and a neutral spine. Hand position changes the load on the wrists and shoulders; change it now and then.',
      path: 'The pedal stroke should be a smooth circle: push forward and down, pull through the bottom and lift the knee over the top. Keep the knees tracking in line with the toes.',
      brace: 'Keep the trunk lightly braced and the upper body relaxed.',
      tempo: 'A cadence of 70 to 100 rpm suits most people. Use higher gears and lower cadence for strength work and lower gears with higher cadence for easy endurance.',
      notes: ['Check the fit of the saddle and the handlebars if your knees, lower back or wrists hurt.', 'Wear a helmet outdoors and use lights in low light.'],
      prog: 'Increase the time first; add intensity or hills later.'
    },
    mist: [
      ['A saddle that is too low or too high', 'A low saddle overloads the knees; a high one makes you rock your hips.', 'Set the saddle so the knee is slightly bent at the bottom of the stroke.'],
      ['Grinding a heavy gear at a low cadence', 'It strains the knees.', 'Shift to an easier gear and pedal smoothly.'],
      ['Hunching the shoulders and gripping the bars', 'It tires your neck and shoulders.', 'Relax your hands and bend your elbows slightly.']
    ],
    stop: ['Chest pain, dizziness or severe breathlessness.', 'Sharp pain in the knees or tingling in the hands that does not ease with a position change.'],
    by: {}
  });

  G.family('rowing', {
    mus: { main: 'heart and lungs', helps: ['quads', 'glutes', 'lats', 'biceps'] },
    label: 'Rowing machine', kind: 'Cardio: steady rowing', motion: 'rowing', unit: 'session', loadH: 'How hard and how long',
    idea: 'Rowing is a full-body cardio exercise. Your legs push, your back swings and your arms pull, all in one smooth stroke. It is low impact and works your heart, your legs and your back.',
    feel: 'You should feel your legs doing most of the work, with your back and arms following. If your arms and back tire first, you are pulling too early.',
    steps: [
      'Sit on the rower with your feet strapped in, your shins vertical and your arms straight, holding the handle. Your back is tall and your shoulders are slightly in front of your hips. This is the "catch".',
      'Push with your legs first. Keep your arms straight and your back tall as the seat slides back.',
      'When your legs are almost straight, lean back a little (about to the one o\'clock position) and then pull the handle to your lower ribs, with your elbows going past your body.',
      'To return, reverse the order: straighten your arms, lean your body forward from the hips, and then bend your knees to slide the seat forward.',
      'Take a steady rhythm: the drive takes about half as long as the return. Row for the time on your plan.'
    ],
    breathe: 'Breathe out during the drive and breathe in on the return.',
    load: 'Set the damper (the fan setting) to about 3 to 5 on most machines: higher is not better. Row for 10 to 30 minutes at an effort where you can talk, at about 18 to 24 strokes a minute.',
    i: {
      set: ['Feet strapped in over the widest part, the handle held with a loose overhand grip, the damper at about 3 to 5.'],
      steps: ['Drive with the legs, then the back, then the arms.', 'Return with the arms, then the back, then the legs.', 'Keep the handle close to a straight line and the stroke rate steady.'],
      cues: ['Legs, back, arms', 'Arms, back, legs', 'Tall back', 'Smooth rhythm', 'Handle to the lower ribs']
    },
    a: {
      pos: 'At the catch: shins vertical, arms straight, shoulders in front of the hips, neutral spine. At the finish: legs extended, a slight lean back, the handle at the lower ribs and the elbows past the body.',
      path: 'The handle travels in a straight line; the legs push for about 60 percent of the power, the back about 30 and the arms about 10 percent. The recovery should take about twice as long as the drive.',
      brace: 'Hold the trunk braced as the legs drive; do not let the lower back round at the catch.',
      tempo: 'A stroke rate of 18 to 24 per minute for steady rowing; a drive-to-recovery ratio of about 1 to 2.',
      notes: ['The damper is not a resistance dial in the usual sense; a lower setting is more like a light boat.', 'Keep your wrists flat and the grip loose.'],
      prog: 'Increase the time first, then add intervals and then stroke rate.'
    },
    mist: [
      ['Pulling with the arms first', 'The arms tire and the legs do little.', 'Push with your legs first and keep your arms straight until the legs are almost straight.'],
      ['Rounding the back at the catch', 'The lower back takes strain.', 'Sit tall and hinge from the hips.'],
      ['Shooting the slide (the legs go but the body stays)', 'The back takes the load.', 'Keep the body and legs moving together on the drive.'],
      ['Setting the damper too high', 'It tires you quickly and strains the back.', 'Use a setting of about 3 to 5.']
    ],
    stop: ['Pain in the lower back, or sharp pain in the knees or ribs.', 'Chest pain or dizziness.'],
    by: {}
  });

  G.family('hiit', {
    mus: { main: 'heart and lungs', helps: ['quads', 'glutes', 'calves'] },
    label: 'Interval training (HIIT)', kind: 'Cardio: hard efforts and rests', motion: 'hiit', unit: 'session', loadH: 'How hard and how long',
    idea: 'Interval training alternates short hard efforts with easy recovery. You get a lot of heart and lung work in a short time. It is demanding, so it is used a few times a week at most.',
    feel: 'You should feel your heart rate climb during the hard efforts and come down during the rests. The efforts are hard but you can finish them with good form.',
    steps: [
      'Warm up for 2 to 3 minutes at an easy pace (running, walking, cycling or rowing, whichever you chose).',
      'Do a hard effort for 30 to 60 seconds: fast, but not an all-out sprint. You should not be able to talk in full sentences.',
      'Recover with an easy pace for the same time (or up to twice as long if you are new). Your breathing should settle.',
      'Repeat the hard and easy periods for 20 to 30 minutes in all. Stop early if your form falls apart.',
      'Cool down for 2 to 3 minutes at an easy pace.'
    ],
    breathe: 'Breathe freely during the hard efforts and let your breathing settle during the rests.',
    load: 'Start with 20 minutes in all, with the easy period twice as long as the hard one. Over several weeks move toward equal times. Do not do hard intervals on more than 2 or 3 days a week.',
    i: {
      set: ['Choose the gentlest mode that you enjoy (bike, rower, walking hills, run) and keep a watch or timer handy.'],
      steps: ['Warm up for 2 to 3 minutes.', 'Alternate hard efforts (30 to 60 seconds) and easy recoveries of the same time or longer.', 'Cool down for 2 to 3 minutes.'],
      cues: ['Hard, not all-out', 'Recover fully', 'Good form', 'Stop if form fades']
    },
    a: {
      pos: 'Pick a mode that you can do with sound technique at high effort: bikes and rowers are low impact, running adds impact.',
      path: 'Aim for efforts at about 8 out of 10 (hard but repeatable) for most intervals, with enough recovery to repeat them. Quality of the last effort should be close to the first.',
      brace: 'Stay relaxed at the shoulders and breathe freely.',
      tempo: 'A 1 to 1 or 1 to 2 work-to-rest ratio works for most people. Use shorter efforts (15 to 30 seconds) with more rest for very hard sessions.',
      notes: ['Intervals tax recovery: schedule them away from your hardest leg sessions.', 'Stop the session if the quality drops sharply.'],
      prog: 'Increase the number of efforts first, then the length, and only then the intensity.'
    },
    mist: [
      ['Starting without a warm-up', 'Your muscles and heart are not ready for hard work.', 'Warm up for 2 to 3 minutes.'],
      ['Going all out on every effort', 'You cannot finish the session and recovery suffers.', 'Aim for hard but repeatable (about 8 out of 10).'],
      ['Skipping the recovery periods', 'You turn it into one long hard effort.', 'Let your breathing settle during the easy periods.'],
      ['Doing them too often', 'Your body does not recover and progress stops.', 'Do hard intervals no more than 2 or 3 times a week.']
    ],
    stop: ['Chest pain or pressure, an irregular heartbeat, dizziness or feeling faint.', 'Nausea that does not pass, or sharp pain in a joint.', 'If you have a heart condition or high blood pressure, talk to a doctor before hard intervals.'],
    by: {}
  });

  G.family('cardio', {
    mus: { main: 'heart and lungs', helps: [] },
    label: 'Steady cardio', kind: 'Cardio: steady effort', motion: 'cardio', unit: 'session', loadH: 'How hard and how long',
    idea: 'Steady cardio means keeping a comfortable effort going for a set amount of time. It strengthens your heart and lungs and helps you recover between lifting days.',
    feel: 'You should feel warm and a little out of breath, with a steady heartbeat. You can talk in short sentences.',
    steps: [
      'Warm up for 3 to 5 minutes at a very easy effort.',
      'Raise the effort to a steady pace where you can talk in short sentences but would not want to sing.',
      'Keep your posture tall, your shoulders relaxed and your breathing even.',
      'Hold that effort for the time on your plan. If it feels too hard, slow down.',
      'Cool down for 3 to 5 minutes at an easy effort.'
    ],
    breathe: 'Breathe in a relaxed rhythm. If you cannot talk, slow down.',
    load: 'Start with 15 to 20 minutes and add a few minutes each week. A conversational effort is about right for most sessions.',
    i: {
      set: ['Comfortable clothes and shoes. Set the machine or the route before you start.'],
      steps: ['Warm up for 3 to 5 minutes.', 'Hold a steady effort at which you can talk in short sentences.', 'Cool down easily.'],
      cues: ['Talk test', 'Tall posture', 'Steady effort']
    },
    a: {
      pos: 'Choose a posture that you can hold for the whole session: tall, relaxed and balanced. Avoid hanging on to the machine rails.',
      path: 'Keep the movement smooth and rhythmic, with a pace that you can hold for the whole session.',
      brace: 'Relaxed breathing; the trunk lightly braced.',
      tempo: 'A steady effort at about 60 to 70 percent of your maximum heart rate for most sessions.',
      notes: ['Mixing modes (for example one bike day and one walk day) spreads the load across joints.'],
      prog: 'Increase the time first, then the effort.'
    },
    mist: [
      ['Going too hard', 'You cannot keep it up and the session becomes unpleasant.', 'Slow down until you can talk in short sentences.'],
      ['Leaning on the machine rails', 'It lowers the effort and strains the back and shoulders.', 'Hold lightly and stand or sit tall.']
    ],
    stop: ['Chest pain, dizziness or unusual shortness of breath.', 'Sharp pain in a joint.'],
    by: {}
  });
})(typeof window !== 'undefined' ? window : globalThis);
