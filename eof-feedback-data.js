// Ready-made suggestions for the EOF placement feedback template, by CEFR level. Everything can be edited in the template.
window.EOFFeedbackData = (function(){
  const LEVELS = ['Pre-A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const GRAMMAR = {
    'Pre-A1': ['Verb be: am, is, are', 'Plural nouns', 'This, that, these, those', 'My, your, his, her', 'Can and can’t', 'There is, there are'],
    A1: ['Present simple', 'Questions with do and does', 'A, an, the', 'Prepositions of time and place', 'Possessive adjectives and pronouns', 'Can and can’t', 'There is, there are', 'Present continuous'],
    A2: ['Past simple', 'Present continuous for plans', 'Going to and will', 'Comparatives and superlatives', 'Much, many, some, any', 'Must, have to, should', 'Present perfect with ever and never', 'Past continuous'],
    B1: ['Present perfect or past simple', 'First and second conditionals', 'Passive voice', 'Relative clauses', 'Modal verbs', 'Reported speech', 'Used to', 'Verb + -ing or infinitive', 'Although, despite, because of'],
    B2: ['Third and mixed conditionals', 'Past modals: must have, can’t have', 'Past perfect', 'Future perfect and continuous', 'Verb patterns and prepositions', 'Passive with reporting verbs', 'Phrasal verbs', 'Linking words', 'Word formation'],
    C1: ['Inversion for emphasis', 'I’d rather, it’s high time', 'Perfect infinitives', 'Participle clauses', 'Cleft sentences', 'Advanced passive structures', 'Collocations', 'Hedging and cautious language'],
    C2: ['Less common inversion', 'Subjunctive forms', 'Ellipsis and substitution', 'Fixed expressions and idioms', 'Shades of modality', 'Register and tone', 'Complex noun phrases']
  };
  const REC = {
    'Pre-A1': { vocab: 'Learn 5 new words a day with pictures: family, colours, food, animals and the classroom.',
      reading: 'Read very short picture stories and match words to pictures.', listening: 'Listen to songs and simple dialogues, and repeat aloud.', writing: 'Copy and complete short sentences about yourself.', speaking: 'Practise saying your name, age and favourite things.',
      priorities: ['Recognise and say everyday words', 'Build simple sentences with be', 'Follow short classroom instructions'] },
    A1: { vocab: 'Learn 30 to 40 everyday words a week in topic groups: home, food, time, travel and work.',
      reading: 'Read short messages, menus and signs, and pick out the key information.', listening: 'Listen to slow, clear dialogues twice: first for the topic, then for details.', writing: 'Write four or five sentences about your day, twice a week.', speaking: 'Practise asking and answering simple questions about daily life.',
      priorities: ['Use the present simple with confidence', 'Ask and answer everyday questions', 'Build a core everyday vocabulary'] },
    A2: { vocab: 'Learn words in short phrases (make a plan, take a photo) and review them every week.',
      reading: 'Read graded readers or short articles for 10 minutes a day.', listening: 'Listen to short announcements and conversations, and note times, places and prices.', writing: 'Write short messages and a simple description each week.', speaking: 'Tell short stories about past events and future plans.',
      priorities: ['Talk clearly about the past and the future', 'Understand the main point of short talks', 'Join sentences with and, but, because and so'] },
    B1: { vocab: 'Learn collocations and common phrasal verbs, and write your own example for each one.',
      reading: 'Read articles on topics you enjoy. Guess new words from context before checking them.', listening: 'Listen to podcasts for learners, first without a transcript and then with it.', writing: 'Write a 120-word email, story or opinion each week.', speaking: 'Give reasons and examples when you share an opinion.',
      priorities: ['Choose the right tense, especially present perfect or past simple', 'Speak for longer and give reasons', 'Move from simple to more precise words'] },
    B2: { vocab: 'Build academic and work-related vocabulary, with word families and precise synonyms.',
      reading: 'Read opinion articles and identify the writer’s main argument and attitude.', listening: 'Listen to interviews and talks at natural speed, and summarise them in three sentences.', writing: 'Write essays or reports with clear paragraphs and a range of linking words.', speaking: 'Discuss both sides of a topic and respond to other people’s ideas.',
      priorities: ['Use complex structures accurately', 'Follow natural, fast speech', 'Express ideas precisely and in order'] },
    C1: { vocab: 'Collect collocations, idioms and formal alternatives from the texts you read.',
      reading: 'Read long articles and essays. Look for implied meaning, tone and irony.', listening: 'Listen to lectures and debates without subtitles, and note the speaker’s position.', writing: 'Write structured arguments and edit them for style and concision.', speaking: 'Present a complex idea clearly and adapt your language to the audience.',
      priorities: ['Recognise implied meaning and attitude', 'Use advanced structures naturally', 'Adapt style to the situation'] },
    C2: { vocab: 'Refine rare collocations, idioms and fine differences between similar words.',
      reading: 'Read literary and specialist texts, and compare how writers create tone.', listening: 'Listen to varied accents, humour and fast discussions.', writing: 'Write in different styles, from formal reports to creative pieces.', speaking: 'Lead discussions and reformulate difficult points smoothly.',
      priorities: ['Polish precision and nuance', 'Keep accuracy in long, complex speech', 'Widen the range of styles'] }
  };
  const STRENGTHS = ['Good control of basic grammar', 'Wide range of vocabulary', 'Understands main ideas when reading', 'Finds details in a text quickly', 'Follows natural speech well', 'Understands the speaker’s attitude', 'Consistent results across skills', 'Answered every question'];
  const IMPROVE = ['Accuracy with verb tenses', 'Range of vocabulary', 'Reading longer texts', 'Understanding implied meaning', 'Following fast speech', 'Listening for details', 'Linking ideas clearly', 'Managing time in a test'];
  const NEXT = ['Join the recommended EOF class', 'Book a first lesson with an EOF teacher', 'Study for 15 to 20 minutes every day', 'Keep a vocabulary notebook', 'Read or listen to something in English every day', 'Take a progress check after eight weeks'];
  // Which grammar point each placement question tests, so topics can be suggested from a student's own wrong answers.
  const TOPIC = {
    g3a1a:['A1',0,'Verb be: am, is, are'], g3a1b:['A1',1], g3a1c:['A1',1,'Present simple negatives'], g3a2a:['A2',0], g3a2b:['A2',2], g3a2c:['A2',4], g3a2d:['A1',7], g3b1a:['B1',6], g3b1b:['B1',4], g3b1c:['B1',5], g3b1d:['B1',8], g3b1e:['B1',2],
    g3b2a:['B2',0], g3b2b:['B2',1], g3b2c:['B2',4], g3b2d:['B2',7], g3b2e:['B2',6], g3b2f:['B2',8], g3c1a:['C1',2], g3c1b:['C1',1], g3c1c:['C1',0], g3c1d:['C1',6], g3c1e:['C1',6], g3c1f:['C1',6], g3c2a:['C2',3], g3c2b:['C2',0,'Concessive clauses: try as he might'], g3c2c:['C1',6,'Precise adjectives and prepositions'], g3c2d:['C1',6,'Precise adjectives and prepositions'], g3c2e:['C2',2,'Formal linking words'], g3c2f:['C2',4,'Future in the past'],
    t3a1a:['A1',0,'Verb be: am, is, are'], t3a1b:['A1',3], t3a1c:['A1',1], t3a2a:['A2',0], t3a2b:['A2',3], t3a2c:['A2',5], t3a2d:['A2',6], t3b1a:['B1',1], t3b1b:['B1',2], t3b1c:['B1',5], t3b1d:['B1',7], t3b1e:['A2',7,'Time words: when, while, until'], t3b1f:['B1',7],
    t3b2a:['B2',0], t3b2b:['B1',7], t3b2c:['B2',3], t3b2d:['B2',4], t3b2e:['B1',8], t3b2f:['B2',6], t3c1a:['C1',0], t3c1b:['C1',2], t3c1c:['C1',1], t3c1d:['B2',0,'Conditionals with but for'], t3c1e:['C2',3], t3c1f:['C1',6],
    jg1:['Pre-A1',1,'A or an'], jg3:['Pre-A1',0], jg4:['Pre-A1',1], jg6:['A1',1,'Present simple negatives'], jg7:['A1',3], jg8:['A1',4], jg10:['A1',1,'Question words'], jg11:['A2',0], jg12:['A2',3], jg13:['A1',7], jg14:['A2',2], jg16:['B1',1], jg17:['A2',6], jg18:['B1',2], jg19:['B1',4], jg20:['B2',4,'Verbs with prepositions']
  };
  // Topics from a saved result (r.items: 1 right, 0 wrong, -1 unanswered), easiest level first; at most `max`.
  function topicsFrom(items, level, max){
    const top = LEVELS.indexOf(level) + 1, out = [];
    Object.keys(TOPIC).filter(id => items && (items[id] === 0 || items[id] === -1)).map(id => { const t = TOPIC[id]; return [LEVELS.indexOf(t[0]), t[2] || GRAMMAR[t[0]][t[1]]]; })
      .filter(x => x[0] <= top).sort((a, b) => a[0] - b[0]).forEach(x => { if(!out.includes(x[1])) out.push(x[1]); });
    return out.slice(0, max || 6);
  }
  return { LEVELS, GRAMMAR, REC, STRENGTHS, IMPROVE, NEXT, TOPIC, topicsFrom };
})();
