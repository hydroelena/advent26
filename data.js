/*
 * Advent Challenge 2026 — curated content library.
 *
 * Everything here is hand-written. Nothing is generated at runtime.
 * The app picks one item per category per day, deterministically,
 * from a seeded shuffle of each list (see app.js → pickItem()).
 *
 * Guidelines the content follows:
 *  - MIND: open, curious, warm questions. No right answers.
 *  - BREATH: 30–120 seconds, gentle pacing for inner calm.
 *  - PHYSICS: everyday movement that needs no equipment,just a bit of curiosity and self-observance.
 */
(function (global) {
  'use strict';

  var MIND = [  
    'What is a small thing that made today a little better than it could have been?',
    'When do you feel most like yourself?',
    'What is something about yourself that you genuinely respect?',
    'What is something you have done that you are quietly proud of?',
    'When was the last time you surprised yourself in a good way?',
    'What is a part of yourself you wish you were kinder to?',
    'What have you been through that made you stronger?',
    'What is something you know about yourself now that you did not know a year ago?',
    'What kind of person do you want to be when nobody is watching?',
    'Whose approval are you still trying to earn?',
    'What would you do differently if you were less afraid of being judged?',
    'What expectation of yourself would you like to let go of?',
    'Where in your life could you say “no” a little more often?',
    'What is one boundary that would make your life more peaceful?',
    'What is something you could forgive yourself for?',
    'What mistake taught you something important?',
    'What would you say to a friend who felt the way you sometimes feel about yourself?',
    'What does being “enough” mean to you?',
    'What would you value about yourself if nobody could see your achievements?',
    'What small things make an ordinary day feel special?',
    'What is something beautiful you noticed recently?',
    'What are you grateful for that you often take for granted?',
    'Who makes you feel most comfortable being yourself?',
    'Who brings out the best in you?',
    'What is something your body does for you that you appreciate?',
    'What does your body seem to be asking for lately?',
    'What can make you lose track of time?',
    'What would make your everyday life a little more joyful?',
    'When was the last time you stopped and really noticed where you were?',
    'If you could give your future self one gift, what would it be?',
    'What dream keeps quietly coming back to you?',
    'What would you try if you were allowed to be a beginner?',
    'What kind of life would make you proud because it feels truly yours?',
    'What would you want to remember about this time in your life?',
    'What is one courageous thing you would like to do?',
    'What are you curious about right now?',
    'If your life were a story, what chapter would you say you are in?',
    'What do you hope to leave more of in the world than you found?',
    'If you truly believed you were worthy of a good life, what would you do differently tomorrow?',    
    'Which smell instantly takes you back to a winter from your childhood?',
    'If this season had a colour only you could see, what would it be?',
    'Who taught you something without ever knowing they did?',
    'Which tiny habit of yours would your younger self find surprising?',
    'What is something you have changed your mind about in the past year?',
    'Where do you feel most like yourself?',
    'What would you like to get better at, just for the joy of it?',
    'Which book, song or film found you at exactly the right time?',
    'What is a compliment you received that you still remember?',
    'If you could keep one moment from this year in a snow globe, which would it be?',
    'What is something ordinary that you find quietly beautiful?',
    'Who would you like to thank this month, and for what?',
    'What does "home" mean to you right now?',
    'What is a tradition you would like to start?',
    'What made you laugh properly recently?',
    'What are you curious about that you have never looked into?',
    'Which place would you return to, if only for an afternoon?',
    'What is a kindness from a stranger you still think about?',
    'What would you do with an unexpected free day next week?',
    'What is something you are proud of that nobody else noticed?',
    'Which season of your life taught you the most?',
    'What would you tell yourself from exactly one year ago?',
    'What is the best gift you have ever given, and why did it work?',
    'Which sound makes you feel calm?',
    'What is a skill someone close to you has that you admire?',
    'What does a good conversation feel like to you?',
    'If you wrote a letter to be opened next December, what would the first line be?',
    'What small luxury makes an ordinary day feel special?',
    'Which little thing are you looking forward to this week?',
    'What is something you have learned from a friend that changed how you see things?',
    'If your week were a weather forecast, what would it say?',
    'What is an idea you keep coming back to?',
    'What would make the end of this year feel complete?',
    'What is the most beautiful view you have ever woken up to?',
    'Which simple meal always feels like a hug?',
    'What would you like more of in the coming year? What would you like less of?',
    'What is a word that describes this year so far, and why that one?'
  ];

  /*
   * Breath practices.
   * Each step is [label, seconds]. Labels: INHALE, EXHALE, PAUSE.
   * PAUSE is always ≤ 4 seconds and soft (no straining).
   * `duration` is the total length of the practice in seconds (30–120).
   */
   var BREATH = [
  {
    name: 'Belly Breathing',
    description: 'Imagine your belly is a small balloon. Breathe in gently through your nose and let your belly expand, then breathe out slowly and let it soften.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Even Snowfall',
    description: 'Imagine snowflakes falling at the same steady pace. Breathe in gently for four counts, then breathe out for four counts without forcing either part.',
    steps: [['INHALE', 4], ['EXHALE', 4]],
    duration: 60
  },
  {
    name: 'Longer Exhale',
    description: 'Imagine each exhale gently settling the snow. Breathe in for four counts, then breathe out slowly for six counts.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Little Box',
    description: 'Imagine drawing a small square in the snow. Breathe in for four counts, pause gently for two, breathe out for four, then pause for two before beginning again.',
    steps: [['INHALE', 4], ['PAUSE', 2], ['EXHALE', 4], ['PAUSE', 2]],
    duration: 60
  },
  {
    name: 'Soft Triangle',
    description: 'Imagine drawing a triangle in the air. Breathe in for four counts, pause gently for two, then breathe out slowly for six counts.',
    steps: [['INHALE', 4], ['PAUSE', 2], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Counting Stars',
    description: 'Imagine following three stars across the winter sky. Breathe in for three counts, breathe out for five, and keep the breath quiet and easy.',
    steps: [['INHALE', 3], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Five and Five',
    description: 'Imagine watching a calm winter lake. Breathe in gently for five counts and breathe out for five counts, keeping both phases equally comfortable.',
    steps: [['INHALE', 5], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Three and Five',
    description: 'Imagine a little candle glowing steadily in the window. Breathe in for three counts and breathe out for five counts.',
    steps: [['INHALE', 3], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Gentle Pause',
    description: 'Imagine a snowflake briefly resting on your mitten. Breathe in for four counts, pause softly for one or two counts, then breathe out for six counts.',
    steps: [['INHALE', 4], ['PAUSE', 2], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Warm Cocoa',
    description: 'Imagine cooling a warm cup of cocoa. Breathe in gently through your nose, then breathe out slowly through softly pursed lips as if cooling the drink.',
    steps: [['INHALE', 3], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Pursed Lips',
    description: 'Imagine blowing gently across a tiny snowflake. Breathe in through your nose for three counts, then breathe out through gently pursed lips for five counts.',
    steps: [['INHALE', 3], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Ocean Under Ice',
    description: 'Imagine slow waves moving beneath a frozen lake. Breathe in gently for four counts and let the exhale flow out for six counts.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Shoulders Down',
    description: 'Imagine your shoulders becoming soft blankets. Breathe in gently without lifting your shoulders, then slowly breathe out and let them relax.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Three-Part Breath',
    description: 'Imagine filling a warm winter coat from the bottom upward. Breathe into your belly, then your ribs, then your upper chest, and slowly release the breath from the chest down through the ribs and belly.',
    steps: [['INHALE', 5], ['EXHALE', 7]],
    duration: 90
  },
  {
    name: 'Ribcage Breathing',
    description: 'Imagine your ribs opening like the doors of a tiny winter cabin. Breathe in gently and feel your ribs widen, then breathe out and feel them soften.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Quiet Nose',
    description: 'Imagine breathing in the clean air of a snowy forest. Keep your mouth closed and breathe gently in and out through your nose.',
    steps: [['INHALE', 4], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Lantern Glow',
    description: 'Imagine a lantern slowly glowing brighter and dimmer. Breathe in gently for four counts and breathe out slowly for six counts.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Fireside Breath',
    description: 'Imagine sitting beside a quiet fireplace. Breathe in through your nose for four counts, pause gently for one count, then breathe out for five counts.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Moonrise',
    description: 'Imagine the moon slowly rising over the rooftops. Breathe in for four counts, then let your breath leave slowly for six counts.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Snow Globe',
    description: 'Imagine the flakes inside a snow globe slowly settling. Breathe in gently for four counts and breathe out for six counts.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Warm Hands',
    description: 'Imagine warming your hands on a mug. Breathe in gently through your nose, then breathe out slowly through softly pursed lips.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Feather Drift',
    description: 'Imagine a feather floating down through still winter air. Breathe in for three counts and breathe out slowly for five counts.',
    steps: [['INHALE', 3], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Quiet Street',
    description: 'Imagine walking along a quiet snowy street. Take a gentle four-count inhale through your nose followed by a relaxed six-count exhale.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Mountain Air',
    description: 'Imagine standing quietly beside a snowy mountain. Breathe in gently for four counts, pause for one comfortable second, then breathe out for five.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Sleigh Bells',
    description: 'Imagine hearing a sleigh move steadily through the snow. Breathe in for four counts and breathe out for four counts, keeping an even rhythm.',
    steps: [['INHALE', 4], ['EXHALE', 4]],
    duration: 90
  },
  {
    name: 'First Light',
    description: 'Imagine the first light appearing behind the winter horizon. Breathe in gently for four counts and breathe out slowly for six.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Chimney Smoke',
    description: 'Imagine a thin ribbon of smoke rising from a chimney. Breathe in gently through your nose, then let the exhale become long, smooth and unforced.',
    steps: [['INHALE', 4], ['EXHALE', 7]],
    duration: 90
  },
  {
    name: 'Gingerbread',
    description: 'Imagine smelling freshly baked gingerbread. Breathe in gently through your nose, then breathe out slowly through your mouth.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Owl at Night',
    description: 'Imagine an owl sitting silently in a snowy tree. Breathe quietly through your nose, making the inhale and exhale as smooth and silent as possible.',
    steps: [['INHALE', 4], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Snow Angel',
    description: 'Imagine slowly making a snow angel. Breathe in for four counts as your arms open, then breathe out for six counts as they return.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Wreath',
    description: 'Imagine tracing a circle around a winter wreath. Breathe in for four counts, pause softly for one count, then breathe out for four counts.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 4]],
    duration: 90
  },
  {
    name: 'Clockwork',
    description: 'Imagine a quiet winter clock ticking steadily. Breathe in for four counts and breathe out for four counts, keeping every cycle the same.',
    steps: [['INHALE', 4], ['EXHALE', 4]],
    duration: 120
  },
  {
    name: 'Gentle Sigh',
    description: 'Imagine fog gently disappearing from a window. Take a normal, comfortable inhale, then let out a slow, relaxed sigh without forcing the air.',
    steps: [['INHALE', 3], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Pine Forest',
    description: 'Imagine standing among quiet pine trees. Breathe in slowly through your nose for four counts and breathe out for six.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Ribbon Breath',
    description: 'Imagine a ribbon floating smoothly through the air. Breathe in for four counts and let the exhale last for six counts without pushing it.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Three and Three',
    description: 'Imagine walking gently through fresh snow. Breathe in for three counts and breathe out for three counts at an easy, even pace.',
    steps: [['INHALE', 3], ['EXHALE', 3]],
    duration: 60
  },
  {
    name: 'Four-Corner Breath',
    description: 'Imagine tracing four corners of a tiny snow-covered window. Breathe in for four, pause for one, breathe out for four, then pause for one.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 4], ['PAUSE', 1]],
    duration: 60
  },
  {
    name: 'Triangle Flow',
    description: 'Imagine a triangle made of moonlight. Breathe in for four counts, pause comfortably for two, then breathe out for six.',
    steps: [['INHALE', 4], ['PAUSE', 2], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Soft Humming',
    description: 'Imagine a warm winter light humming quietly in the room. Breathe in gently through your nose, then hum softly during the exhale until the breath naturally runs out.',
    steps: [['INHALE', 4], ['HUM', 6]],
    duration: 60
  },
  {
    name: 'Bee Breath',
    description: 'Imagine a tiny bee resting on a winter flower. Breathe in gently through your nose, then make a soft humming sound while breathing out.',
    steps: [['INHALE', 4], ['HUM', 6]],
    duration: 90
  },
  {
    name: 'Candle Flicker',
    description: 'Imagine a candle flame that moves but does not go out. Breathe in through your nose, then breathe out gently through pursed lips as if making the flame move without extinguishing it.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Nostril Switch',
    description: 'Imagine two snowy paths meeting in the forest. Close your right nostril gently, breathe in through the left, switch sides, and breathe out through the right; then reverse the pattern.',
    steps: [['LEFT IN', 4], ['RIGHT OUT', 4], ['RIGHT IN', 4], ['LEFT OUT', 4]],
    duration: 120
  },
  {
    name: 'Alternate Path',
    description: 'Imagine choosing a different snowy path with each breath. Close one nostril gently, inhale through the other, switch, and exhale through the opposite nostril; continue alternating sides.',
    steps: [['LEFT IN', 4], ['RIGHT OUT', 4], ['RIGHT IN', 4], ['LEFT OUT', 4]],
    duration: 90
  },
  {
    name: 'Left Side Calm',
    description: 'Imagine one quiet path through a snowy forest. Gently close your right nostril and breathe slowly in and out through the left nostril.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Right Side Calm',
    description: 'Imagine sunlight touching one snowy path. Gently close your left nostril and breathe slowly in and out through the right nostril.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Alternate Box',
    description: 'Imagine a small square moving between two snowy paths. Inhale through one nostril for four counts, pause for one, exhale through the other for four, then switch sides.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 4], ['PAUSE', 1]],
    duration: 120
  },
  {
    name: 'Belly and Ribs',
    description: 'Imagine filling a soft winter coat from the bottom upward. Breathe in so your belly expands first and your ribs widen next, then slowly release the breath.',
    steps: [['INHALE', 5], ['EXHALE', 7]],
    duration: 90
  },
  {
    name: 'Low Breath',
    description: 'Imagine a small warm light glowing low in your belly. Keep your shoulders relaxed, breathe into your lower belly, and slowly breathe out.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Wide Ribs',
    description: 'Imagine your ribs opening gently like a pair of winter doors. Breathe in and feel the sides of your ribcage widen, then breathe out and let them soften.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Hand on Belly',
    description: 'Imagine your hand resting on a warm blanket. Place one hand on your belly, breathe in so the hand gently rises, then breathe out as it falls.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Hand on Chest',
    description: 'Imagine your chest rising like a quiet winter sunrise. Place one hand on your chest and breathe gently without trying to make the movement large.',
    steps: [['INHALE', 4], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Five-Count Rhythm',
    description: 'Imagine a slow winter train moving at an even pace. Breathe in for five counts and breathe out for five counts.',
    steps: [['INHALE', 5], ['EXHALE', 5]],
    duration: 120
  },
  {
    name: 'Six-Count Rhythm',
    description: 'Imagine snow falling in a slow, steady rhythm. Breathe in for three counts and breathe out for three counts, keeping the breath easy.',
    steps: [['INHALE', 3], ['EXHALE', 3]],
    duration: 90
  },
  {
    name: 'Four-Six Rhythm',
    description: 'Imagine a pendulum moving calmly from side to side. Breathe in for four counts and breathe out for six counts.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Three-Five Rhythm',
    description: 'Imagine a little snowflake drifting downward. Breathe in for three counts and breathe out for five counts.',
    steps: [['INHALE', 3], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Four-One-Five',
    description: 'Imagine a snowflake pausing briefly before it lands. Breathe in for four counts, pause comfortably for one, then breathe out for five.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Four-Two-Four',
    description: 'Imagine three gentle steps across fresh snow. Breathe in for four counts, pause softly for two, then breathe out for four.',
    steps: [['INHALE', 4], ['PAUSE', 2], ['EXHALE', 4]],
    duration: 90
  },
  {
    name: 'Three-Two-Five',
    description: 'Imagine a small lantern glowing, resting, then dimming. Breathe in for three counts, pause for two, and breathe out for five.',
    steps: [['INHALE', 3], ['PAUSE', 2], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Four-Two-Six',
    description: 'Imagine a winter sunrise slowly spreading across the sky. Breathe in for four counts, pause gently for two, then breathe out for six.',
    steps: [['INHALE', 4], ['PAUSE', 2], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Gentle Hold',
    description: 'Imagine a snowflake floating briefly in still air. Breathe in for four counts, hold gently for one count without straining, then breathe out for six.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Breath Wave',
    description: 'Imagine a wave rolling toward a quiet shore. Let your inhale rise gently from your belly toward your ribs, then let the exhale flow back down.',
    steps: [['INHALE', 5], ['EXHALE', 7]],
    duration: 90
  },
  {
    name: 'Window Breath',
    description: 'Imagine slowly clearing frost from a window. Breathe in through your nose, then breathe out slowly through your mouth as if gently warming the glass.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Soft Straw',
    description: 'Imagine breathing through a very wide, imaginary straw. Breathe in normally through your nose, then make the exhale slow and narrow through gently pursed lips.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Quiet Hum',
    description: 'Imagine the quiet sound of a distant winter train. Breathe in gently, then make a soft humming sound throughout the exhale.',
    steps: [['INHALE', 4], ['HUM', 6]],
    duration: 120
  },
  {
    name: 'Humming Circle',
    description: 'Imagine a warm circle of sound around you. Breathe in through your nose for four counts, then hum gently while breathing out for six.',
    steps: [['INHALE', 4], ['HUM', 6]],
    duration: 90
  },
  {
    name: 'Silent Count',
    description: 'Imagine counting falling snowflakes in your head. Breathe in quietly for four counts and breathe out quietly for six, without making the breath deeper than feels natural.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Breath with Fingers',
    description: 'Imagine tracing a snowy path with your finger. Slowly trace upward while you inhale for four counts and downward while you exhale for six.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Breath with Shoulders',
    description: 'Imagine your shoulders becoming heavy winter blankets. Breathe in gently while keeping them relaxed, then breathe out and consciously let them drop.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Breath with Jaw',
    description: 'Imagine your jaw melting like snow in sunlight. Keep your teeth slightly apart, breathe in gently, then slowly breathe out and relax your jaw.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Three Slow Breaths',
    description: 'Imagine three large snowflakes drifting past your window. Take three slow breaths, inhaling gently through your nose and exhaling a little longer each time.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Breath Awareness',
    description: 'Imagine sitting beside a silent winter lake. Do not change your breathing at first; simply notice the inhale and exhale, then gently allow the exhale to become a little longer.',
    steps: [['INHALE', 4], ['EXHALE', 5]],
    duration: 90
  },
  {
    name: 'Natural Breath',
    description: 'Imagine watching snow fall without trying to change its path. Let your breathing stay completely natural and simply notice each inhale and each exhale.',
    steps: [['INHALE', 4], ['EXHALE', 4]],
    duration: 60
  },
  {
    name: 'Settling Breath',
    description: 'Imagine a snow globe slowly becoming clear. Breathe in gently for four counts and breathe out slowly for six, allowing your body to become still.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Winter Evening',
    description: 'Imagine the quiet of a winter evening settling around you. Breathe in through your nose for four counts, pause comfortably for one, and breathe out for six.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Snowy Path',
    description: 'Imagine walking slowly along a snowy path. Breathe in for four counts and breathe out for six, keeping the pace comfortable enough to continue easily.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 120
  },
  {
    name: 'Quiet Cabin',
    description: 'Imagine sitting inside a warm cabin while snow falls outside. Breathe gently through your nose, keeping the inhale soft and the exhale slow.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 60
  },
  {
    name: 'Winter Breeze',
    description: 'Imagine a soft winter breeze moving past your face. Breathe in gently through your nose and breathe out slowly through your mouth.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  },
  {
    name: 'Calm Current',
    description: 'Imagine a slow current moving beneath the ice. Breathe in for four counts, pause gently for one, then breathe out for five.',
    steps: [['INHALE', 4], ['PAUSE', 1], ['EXHALE', 5]],
    duration: 60
  },
  {
    name: 'Last Snowflake',
    description: 'Imagine the last snowflake of the day drifting slowly to the ground. Breathe in gently for four counts and let the breath out for six.',
    steps: [['INHALE', 4], ['EXHALE', 6]],
    duration: 90
  }
];
 
  /*
   * Physics (movement). 
   */
 var PHYSICS = [
  {
    name: 'Bodyweight Squats',
    description: 'Stand with feet about shoulder-width apart. Bend your knees and hips to lower down, then drive through your feet to stand tall.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Wall Push-Ups',
    description: 'Place your hands on a wall at chest height. Bend your elbows to bring your chest toward the wall, then push yourself away.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Incline Push-Ups',
    description: 'Place your hands on a sturdy table or counter. Keep your body straight as you lower your chest and press back up.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Push-Ups',
    description: 'Start in a plank with hands under your shoulders. Lower your chest toward the floor while keeping your body straight, then push back up.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Reverse Lunges',
    description: 'Step one foot backward, lower both knees under control, then push through the front foot to return. Alternate legs.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Forward Lunges',
    description: 'Step forward and lower your body until both knees are comfortably bent, then push back to standing. Alternate legs.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Glute Bridges',
    description: 'Lie on your back with knees bent and feet on the floor. Push through your feet to lift your hips, squeeze your glutes, then lower slowly.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Calf Raises',
    description: 'Stand tall and rise onto the balls of your feet, then lower your heels slowly. Keep your body upright.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Wall Sit',
    description: 'Lean your back against a wall and slide down until your knees are comfortably bent. Hold the position while breathing normally.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Step-Ups',
    description: 'Step onto a low, stable step with one foot, bring the other foot up, then step down under control. Alternate the leading leg.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Jumping Jacks',
    description: 'Jump your feet apart while raising your arms overhead, then jump your feet together and lower your arms.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Marching',
    description: 'March in place while swinging your arms naturally. Gradually lift your knees higher while keeping a steady rhythm.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 60 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'High Knees',
    description: 'Run or march in place, lifting your knees toward hip height while driving your arms naturally.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Butt Kicks',
    description: 'Jog in place while bringing your heels toward your glutes. Keep your steps light and your upper body relaxed.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Mountain Climbers',
    description: 'Start in a high plank. Drive one knee toward your chest, return it, then switch legs in a controlled rhythm.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Plank',
    description: 'Support yourself on your forearms and toes, or knees for an easier version. Keep your body in a straight line and brace your core gently.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Side Plank',
    description: 'Support yourself on one forearm and the side of your foot or knee. Keep your hips lifted and your body aligned, then switch sides.',
    easy: '1 round × 15 sec each side',
    medium: '2 rounds × 20 sec each side',
    hard: '3 rounds × 30 sec each side'
  },
  {
    name: 'Dead Bug',
    description: 'Lie on your back with arms up and knees bent. Slowly lower the opposite arm and leg toward the floor, then return and switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Bird Dog',
    description: 'Start on hands and knees. Extend one arm and the opposite leg, return to the starting position, then switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Superman',
    description: 'Lie on your stomach and gently lift your opposite arm and leg, or both arms and legs for a harder version. Lower with control.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Skater Steps',
    description: 'Step or jump diagonally from side to side, reaching the opposite leg behind you like a speed skater.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Lateral Lunges',
    description: 'Step wide to one side and bend that knee while keeping the other leg straighter. Push back to the center and switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Squat to Reach',
    description: 'Lower into a squat, then stand tall and reach both arms overhead. Repeat smoothly.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Squat Pulses',
    description: 'Lower into a comfortable squat and make small controlled movements up and down without fully standing between repetitions.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Split Squats',
    description: 'Stand in a staggered stance and lower your body straight down, then push through your feet to rise. Switch legs halfway through.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Single-Leg Glute Bridge',
    description: 'Lie on your back with one foot planted and the other leg lifted. Raise your hips, lower slowly, then switch sides.',
    easy: '1 round × 20 sec each side',
    medium: '2 rounds × 30 sec each side',
    hard: '3 rounds × 40 sec each side'
  },
  {
    name: 'Bear Crawl',
    description: 'Start on hands and feet with knees hovering just above the floor. Move forward or backward with opposite hand and foot moving together.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Crab Walk',
    description: 'Sit with your hands behind you and feet on the floor, lift your hips slightly and move sideways using your hands and feet.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Bear Plank Shoulder Taps',
    description: 'Hold a bear position with knees hovering just above the floor. Lift one hand to tap the opposite shoulder, then switch.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Plank Shoulder Taps',
    description: 'Hold a high plank and slowly tap one shoulder with the opposite hand. Keep your hips as still as possible.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Bicycle Crunches',
    description: 'Lie on your back with hands lightly behind your head. Bring one knee toward your chest while rotating the opposite shoulder toward it, then switch.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Reverse Crunches',
    description: 'Lie on your back with knees bent. Gently draw your knees toward your chest and lift your hips slightly, then lower with control.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Glute Bridge March',
    description: 'Hold your hips lifted in a glute bridge. Slowly lift one foot a few centimetres, put it down, then switch sides.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Fast Feet',
    description: 'Stand with knees slightly bent and take very quick, light steps in place while keeping your upper body controlled.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Lateral Shuffle',
    description: 'Stay low and take quick steps sideways for several metres, then change direction. Keep your knees slightly bent.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Front Kicks',
    description: 'Stand tall and gently kick one leg forward to a comfortable height, return it, then alternate legs.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Shadow Boxing',
    description: 'Stand with soft knees and throw controlled punches into the air, alternating arms. Keep your shoulders relaxed and move your feet.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Boxer Shuffle',
    description: 'Bounce lightly from foot to foot like a boxer, shifting your weight smoothly while keeping your knees soft.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Burpees',
    description: 'Squat down, place your hands on the floor, step or jump your feet back, return to the squat and stand. Add a jump for a harder version.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Squat Jumps',
    description: 'Lower into a squat and jump upward, landing softly with bent knees before repeating.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 25 sec',
    hard: '3 rounds × 40 sec'
  },
  {
    name: 'Tuck Jumps',
    description: 'Jump upward and bring your knees toward your chest, then land softly and reset before the next jump.',
    easy: '1 round × 10 sec',
    medium: '2 rounds × 20 sec',
    hard: '3 rounds × 30 sec'
  },
  {
    name: 'Broad Jumps',
    description: 'Bend your knees and swing your arms, then jump forward and land softly with bent knees. Walk back and repeat.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 25 sec',
    hard: '3 rounds × 40 sec'
  },
  {
    name: 'Mountain Climber Sprint',
    description: 'Start in a high plank and alternate your knees toward your chest quickly while keeping your shoulders over your hands.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'High-Knee Sprint',
    description: 'Run in place with quick steps and drive your knees upward while pumping your arms.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Skater Jumps',
    description: 'Jump sideways from one leg to the other, landing softly and reaching toward the landing side.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Bear Crawl Sprint',
    description: 'Move forward in a bear crawl with your knees hovering just above the floor. Keep your back stable and move quickly but under control.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Plank to Down Dog',
    description: 'Start in a high plank. Push your hips back and up, then return to the plank while keeping the movement controlled.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Inchworm',
    description: 'From standing, fold forward, walk your hands out to a plank, then walk your hands back and stand tall.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Walkout Push-Up',
    description: 'Fold forward, walk your hands into a plank, perform a push-up or hold the plank, then walk your hands back and stand.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Reverse Plank',
    description: 'Sit with your legs extended and hands behind you. Press through your hands and heels to lift your hips and hold your body in a straight line.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Single-Leg Balance Reach',
    description: 'Stand on one leg and reach the opposite leg backward while leaning your torso forward. Return upright and switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Lateral Leg Raises',
    description: 'Stand tall and lift one leg out to the side without leaning your torso. Lower it with control and switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Fire Hydrants',
    description: 'Start on hands and knees. Lift one knee out to the side while keeping your hips level, then lower it and switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Donkey Kicks',
    description: 'Start on hands and knees. Drive one heel upward while keeping your knee bent, then lower it and switch sides.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Sit-to-Stand',
    description: 'Sit on a sturdy chair and stand up without using your hands if possible, then lower yourself back down with control.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Fast Squats',
    description: 'Perform bodyweight squats at a quicker but controlled pace. Keep your knees tracking in the same direction as your toes.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Jump Rope Without Rope',
    description: 'Bounce lightly on the balls of your feet as if skipping rope. Keep the jumps small and rhythmic.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Invisible Jump Rope',
    description: 'Pretend to turn a jump rope with your wrists while making small rhythmic jumps. Keep your landing quiet and soft.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Power Step-Ups',
    description: 'Step quickly onto a low, stable step and drive through the leading leg. Alternate sides while staying controlled.',
    easy: '1 round × 30 sec',
    medium: '2 rounds × 45 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Reverse Lunge to Knee Drive',
    description: 'Step backward into a lunge, then drive the rear knee forward and up as you return to standing. Alternate legs.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Squat to Knee Drive',
    description: 'Perform a squat, stand up and drive one knee toward your chest. Squat again and drive the other knee.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Lunge to Side Kick',
    description: 'Step back into a reverse lunge, return to standing and kick the same leg gently out to the side. Alternate legs.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 40 sec',
    hard: '3 rounds × 60 sec'
  },
  {
    name: 'Plank Knee Drives',
    description: 'Hold a high plank and bring one knee toward the outside of your elbow, return it, then switch sides.',
    easy: '1 round × 20 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  },
  {
    name: 'Jumping Lunges',
    description: 'Start in a split stance and switch legs with a small jump, landing softly in the opposite stance.',
    easy: '1 round × 10 sec',
    medium: '2 rounds × 20 sec',
    hard: '3 rounds × 30 sec'
  },
  {
    name: 'Bear Plank',
    description: 'Start on hands and knees, tuck your toes and lift your knees a few centimetres from the floor. Hold your back steady.',
    easy: '1 round × 15 sec',
    medium: '2 rounds × 30 sec',
    hard: '3 rounds × 45 sec'
  }
];

  global.ADVENT_DATA = {
    MIND: MIND,
    BREATH: BREATH,
    PHYSICS: PHYSICS,
    SAFETY: {
      BREATH: 'Stop if you feel dizzy, uncomfortable or unwell. Breathe normally.',
      PHYSICS_LEVEL: 'Choose the level that feels right for you today.',
      PHYSICS: 'Stop if you feel pain or feel unwell.'
    }
  };
})(window);
