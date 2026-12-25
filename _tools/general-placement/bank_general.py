# EOF General English Placement Test (v3, A1-C2) - question bank. Correct option written FIRST;
# build_general_test.py stores a fixed shuffled order and the page shuffles again for every student.
# Wrong options are kept close in length to the right one, so an answer can't be spotted by its length.
GRAMMAR = [
 # A1
 ('g3a1a', 'A1', "My sister ___ a nurse at the city hospital.", ["is", "are", "be", "am"]),
 ('g3a1b', 'A1', "___ you like coffee or tea?", ["Do", "Is", "Does", "Are"]),
 ('g3a1c', 'A1', "We ___ have any milk. Can you buy some, please?", ["don't", "doesn't", "isn't", "aren't"]),
 # A2
 ('g3a2a', 'A2', "I ___ to Italy with my family last summer.", ["went", "have gone", "go", "am going"]),
 ('g3a2b', 'A2', "Look at those dark clouds! It ___ rain.", ["is going to", "is raining to", "goes to", "will to"]),
 ('g3a2c', 'A2', "How ___ sugar do you want in your tea?", ["much", "many", "few", "lot"]),
 ('g3a2d', 'A2', "Sorry, I can't talk now. I ___ dinner for the children.", ["am making", "make", "made", "have made"]),
 # B1
 ('g3b1a', 'B1', "When I was a child, I ___ play in the street until it got dark.", ["used to", "was used to", "would to", "use to"]),
 ('g3b1b', 'B1', "You ___ wear a uniform at our school. It's optional.", ["don't have to", "mustn't", "can't", "haven't"]),
 ('g3b1c', 'B1', "My boss liked my coat and asked me where ___ it.", ["I had bought", "had I bought", "did I buy", "was I buying"]),
 ('g3b1d', 'B1', "The flat is perfect for us, ___ it's a bit far from the centre.", ["although", "despite", "in spite", "because of"]),
 ('g3b1e', 'B1', "This bridge ___ in 1890 and it is still in use today.", ["was built", "built", "has built", "is building"]),
 # B2
 ('g3b2a', 'B2', "If I hadn't missed the flight, I ___ on a beach in Spain right now.", ["would be", "will be", "had been", "am"]),
 ('g3b2b', 'B2', "Marta always answers at once, so she ___ my message yet.", ["can't have read", "needn't have read", "needn't read", "shouldn't read"]),
 ('g3b2c', 'B2', "The manager insisted ___ the report before anyone else saw it.", ["on checking", "to check", "for checking", "to checking"]),
 ('g3b2d', 'B2', "You'd better take some cash, ___ the café doesn't accept cards.", ["in case", "unless", "as long as", "so that"]),
 ('g3b2e', 'B2', "The company has had to ___ fifty workers because of falling sales.", ["lay off", "put off", "call off", "break off"]),
 ('g3b2f', 'B2', "His explanation was so ___ that nobody in the room believed it.", ["unconvincing", "unconvinced", "convincingly", "convinced"]),
 # C1
 ('g3c1a', 'C1', "The original letters are thought ___ in the fire of 1912.", ["to have been destroyed", "that they were destroyed", "to have destroyed", "being destroyed"]),
 ('g3c1b', 'C1', "I'd sooner you ___ anyone about this until it's official.", ["didn't tell", "won't tell", "haven't told", "aren't telling"]),
 ('g3c1c', 'C1', "Such ___ the demand for tickets that the website crashed within minutes.", ["was", "had", "did", "being"]),
 ('g3c1d', 'C1', "The proposal was rejected on the ___ that it would cost too much.", ["grounds", "reasons", "causes", "terms"]),
 ('g3c1e', 'C1', "The new director is, ___ all accounts, extremely difficult to work with.", ["by", "with", "at", "in"]),
 ('g3c1f', 'C1', "The scandal dealt a serious ___ to the party's reputation.", ["blow", "harm", "strike", "damage"]),
 # C2
 ('g3c2a', 'C2', "Her argument, though elegant, simply doesn't hold ___.", ["water", "ground", "line", "air"]),
 ('g3c2b', 'C2', "Try ___ he might, he could not get the engine to start.", ["as", "however", "whatever", "even"]),
 ('g3c2c', 'C2', "She was so absorbed in the book that she was ___ to everything around her.", ["oblivious", "unaware", "ignorant", "heedless"]),
 ('g3c2d', 'C2', "To many observers, the minister's resignation was ___ to an admission of guilt.", ["tantamount", "synonymous", "consistent", "comparable with"]),
 ('g3c2e', 'C2', "The plan was finally approved, ___ with some reservations.", ["albeit", "despite", "nonetheless", "whereas"]),
 ('g3c2f', 'C2', "Little did the investors know that they ___ lose everything within a week.", ["were to", "were about", "had been to", "would have"]),
]

C2_TEXT = """When a great building burns, two instincts compete. The first is to put it back exactly as it was; the second, rarily voiced in the immediate aftermath because it sounds callous, is to ask what "as it was" could possibly mean. Most venerable buildings are less a single creation than an accumulation of accidents, afterthoughts and repairs. The spire whose loss is mourned may itself have been a nineteenth-century flourish, deplored in its day as a vulgar imposition upon an older and plainer roof. To restore is therefore to choose, and the choice is seldom acknowledged as one.

Advocates of faithful reconstruction tend to present their case as a modest one: they merely wish to efface themselves before the past. I have never found this convincing. There is something distinctly immodest in the belief that a century of weather, neglect and use can be undone by sufficiently skilled hands, and that the result will be anything other than a portrait of our own idea of history. The Victorians who scraped medieval churches back to an imagined purity were likewise persuaded of their humility. We now regard their handiwork with dismay, while assuming, on no very obvious grounds, that posterity will be kinder to ours.

None of this amounts to a plea for leaving ruins to crumble. A roof that keeps out the rain is worth more to a building than any quantity of theory, and those who wax lyrical about decay are seldom the ones obliged to live beneath it. What I would ask for is candour. Let the new stone look new; let the join be visible to anyone who cares to look for it. A repair that admits to being a repair takes nothing from the original. It is the seamless one, so flattering to the restorer's skill, that quietly asks us to stop asking questions.""".replace('rarily', 'rarely')

# Texts and recordings marked keep=True stay exactly as they were in the previous version.
READING_KEEP = ['rA2', 'rB1', 'rB2', 'rC1']      # passages kept; questions below replace the old ones where given
READING_Q = {
 'rB2': [
  ("In the first paragraph, the writer mentions silence in order to show", ["how greatly these city centres have changed", "that the centres are no longer lively places", "why tourists now prefer car-free cities", "how strictly the new rules are applied"]),
  ("What does the writer suggest about the shopkeepers' worries?", ["Experience partly confirmed them", "Opponents of the scheme invented them", "They vanished when tourists arrived", "They proved to be entirely unfounded"]),
  ("What is the critics' main point in the second paragraph?", ["The gains and losses are shared unfairly", "Poorer people cannot afford to visit the centre", "Traffic in the whole city rises after a ban", "Politicians ignore pollution in tourist areas"]),
  ("Which idea does the final sentence support?", ["Good alternatives persuade people better than rules", "Drivers change their habits only when bans are strict", "Most people will never be willing to give up driving", "Public transport ought to be free for local residents"]),
 ],
 'rC1': [
  ("What does the writer imply about productivity apps in the first paragraph?", ["They may add to the problem they claim to solve", "They are honest about what they cannot achieve", "They work well when tasks are ranked carefully", "They were more useful when they first appeared"]),
  ("Why does the writer mention a dentist's appointment?", ["As a task that suits the logic of a list", "As a task that people tend to postpone", "To show that small tasks matter the most", "To suggest that health should come first"]),
  ("According to the text, what is the danger of \"completion bias\"?", ["A sense of progress hides neglected work", "Hard tasks are rushed so they can be ticked off", "People add finished tasks to make lists longer", "Workers feel guilty about unfinished tasks"]),
  ("What does the writer finally see as a list's greatest value?", ["It can make us question what we leave undone", "It measures our progress on difficult problems", "It frees up time for more demanding projects", "It proves that trivial tasks are unimportant"]),
 ],
}
READING_NEW = [dict(id='rC2', level='C2', title='As it was', passage=C2_TEXT, qs=[
  ("Why does the writer refer to the spire in the first paragraph?", ["To show that the \"original\" may itself be an addition", "To suggest that older roofs were generally better built", "To explain why the fire caused such extensive damage", "To argue that the public misjudges great architecture"]),
  ("How does the writer regard people who want faithful reconstruction?", ["As less humble than they believe themselves to be", "As better informed than their Victorian predecessors", "As dishonest about what their projects will cost", "As too willing to let old buildings fall into ruin"]),
  ("What does the writer imply about today's restorers at the end of the second paragraph?", ["They have little reason to expect a better verdict", "They have learned from the errors of the Victorians", "They worry too much about what the future will think", "They deserve more sympathy than they usually receive"]),
  ("What is the writer's objection to a \"seamless\" repair?", ["It hides the fact that a choice was made", "It costs more than most buildings can justify", "It weakens the older stone that surrounds it", "It draws attention to the restorer's skill"]),
 ])]
LISTENING_KEEP = ['lA2', 'lB1', 'lB2', 'lC1']
LISTENING_Q = {
 'lB2': [
  ("What concerns Dr Hale more than how long people sleep?", ["How much their bedtimes vary", "How late they usually go to bed", "How early they have to get up", "How often they wake at night"]),
  ("What does Dr Hale imply about sleeping late at weekends?", ["Its benefit comes at a cost", "It fully makes up for lost sleep", "It has no real effect on the body", "It is only good for younger adults"]),
  ("What does his research suggest about phones at bedtime?", ["What we use them for matters most", "Their screens need to be less bright", "Any use at all keeps the brain alert", "Music is as harmful as messages"]),
  ("How does Dr Hale describe his main piece of advice?", ["Dull but highly effective", "Simple but often ignored", "Hard to follow at weekends", "Useful only for poor sleepers"]),
 ],
 'lC1': [
  ("How does the speaker treat the explanation involving concrete and asphalt?", ["She accepts it but plays down its importance", "She rejects it because of recent evidence", "She presents it as the view she used to hold", "She uses it to support her main argument"]),
  ("What point does the comparison with sweating make?", ["Trees do more than block the sun", "Cities lose water in hot weather", "Heat makes people less active", "Plants suffer in high temperatures"]),
  ("Why, according to the speaker, does it matter what causes the problem?", ["It determines where money will be spent", "It shows which cities are most at risk", "It affects how temperature is measured", "It explains why older residents move away"]),
  ("What is the speaker's attitude to reflective roofs?", ["They have a place, but not as the only answer", "They are a waste of money in most large cities", "They should be fitted before trees are planted", "They work well only in the hottest climates"]),
 ],
}
LISTENING_NEW = [dict(id='lC2', level='C2', title='A radio essay: judging a prize', speed=1.03, voice='bm_george', paras=[
  "I was asked recently to judge a competition for popular science writing, and I came away with a nagging suspicion that we've got the whole business of clarity slightly wrong. Don't misunderstand me: I've sat through enough impenetrable lectures to know what the alternative looks like. But entry after entry was so eager to reassure me, so quick to compare a virus to a burglar, or the brain to a computer, that by the end I felt I'd been handed a great many keys, and not one door.",
  "The trouble with a good comparison is that it works. You get that little click of recognition, and you stop. Nobody goes on to ask in what respects the brain isn't a computer, which is, of course, where the interesting part begins.",
  "A colleague of mine, who's far more charitable than I am, says that half an understanding is better than none. I used to nod along to that. These days I'm not so sure, because someone who knows they don't understand will at least keep asking.",
  "So what did we give the prize to? To a rather awkward piece about soil, as it happens, which broke off two thirds of the way through to admit that the author had misread her own results. It won't be to everyone's taste. One of my fellow judges called it a confession in search of an editor, and he wasn't altogether wrong. But it was the only one that left me with a better question than the one I'd arrived with.",
 ], qs=[
  ("What does the speaker mean by \"a great many keys, and not one door\"?", ["The entries explained a lot but led nowhere", "The entries were too technical to be enjoyed", "The entries all dealt with the same few topics", "The entries gave answers that didn't agree"]),
  ("What is the speaker's objection to effective comparisons?", ["They satisfy our curiosity too early", "They are hard for experts to invent", "They make science seem frightening", "They are usually based on old ideas"]),
  ("How has the speaker's response to his colleague's opinion changed?", ["He has come to doubt it", "He has learned to accept it", "He now finds it too harsh", "He now sees it as a joke"]),
  ("What does the speaker suggest about the winning piece?", ["Its merits outweighed its obvious faults", "Its author was wrong to admit her mistake", "It won only because other judges liked it", "It was more polished than its competitors"]),
 ])]
