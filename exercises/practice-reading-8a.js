// ============================================================
//  PRACTICE READING TEXTS - Dream Team 1 (class 8.a)          (written 17 Dec 2026)
//  For the Reading exercise on the exercises page and the reading duels. The texts in reading-8a.js stay for the
//  printed tests only (decision of the teacher, 17 Dec 2026), so pupils do not practise the test texts beforehand.
//  Same format: window.PRACTICE_READING[unit id] = [ { t: title, x: text, tf: [[statement, 'T' | 'F' | 'DS'], ...],
//  q: [[question, answer], ...] }, ... ]. Two texts per unit, same level and grammar as the unit.
// ============================================================
window.PRACTICE_READING = window.PRACTICE_READING || {};
Object.assign(window.PRACTICE_READING, {

dt1u0: [
  { t: "My new classroom",
    x: "This year our classroom is on the second floor. It has got big windows and a green board. There are twenty-two desks and a computer for the teacher. I sit next to Nina. She is very good at Maths and she helps me. Our class teacher is Mr Novak. He teaches History and he has got a funny brown dog. On Fridays we have got PE in the morning and Art in the afternoon. I love Fridays!",
    tf: [["The classroom is on the second floor.", "T"], ["There are twenty-five desks.", "F"], ["Nina is good at Maths.", "T"], ["Mr Novak teaches Geography.", "F"], ["The writer has got PE on Fridays.", "T"], ["Nina has got a brother.", "DS"]],
    q: [["Who does the writer sit next to?", "Nina."], ["What has Mr Novak got?", "A funny brown dog."], ["Which day does the writer love?", "Friday."]] },
  { t: "Meet Luka",
    x: "Luka is fourteen and he lives in Koper, near the sea. He has got one sister, Maja, and a grey cat. Luka goes to school by bike. His favourite subject is Science because he likes experiments. After school he plays water polo three times a week. He doesn't like Music lessons because he can't sing. Every summer Luka and his family go sailing. His dream is to sail around the world one day.",
    tf: [["Luka lives near the sea.", "T"], ["Luka has got a brother.", "F"], ["Luka goes to school by bike.", "T"], ["Luka likes Music lessons.", "F"], ["Luka plays water polo.", "T"], ["Maja is older than Luka.", "DS"]],
    q: [["Why does Luka like Science?", "Because he likes experiments."], ["How often does he play water polo?", "Three times a week."], ["What is Luka's dream?", "To sail around the world."]] }
],

dt1u1: [
  { t: "At the talent show",
    x: "It's Thursday afternoon and the school talent show is starting. Kim is on the stage now. She can juggle five balls and the children are cheering. Next to the stage, two boys are waiting with their drums. Their teacher is checking the microphones. Lara can't sing, but she can do magic tricks, and she is practising behind the curtain. In the front row the head teacher is smiling. Everybody is having fun.",
    tf: [["The talent show is on Thursday.", "T"], ["Kim can juggle five balls.", "T"], ["The boys are playing the guitar.", "F"], ["Lara can sing.", "F"], ["The head teacher is in the front row.", "T"], ["Kim is the winner of the show.", "DS"]],
    q: [["What is the teacher checking?", "The microphones."], ["What can Lara do?", "Magic tricks."], ["Where is Lara practising?", "Behind the curtain."]] },
  { t: "Busy at the farm",
    x: "Today Peter is helping on his uncle's farm. Right now he is feeding the chickens and his cousin Eva is milking a cow. Peter can drive a small tractor, but he can't ride a horse. Eva can ride very well. Their uncle is repairing a fence and their aunt is picking apples. The farm dog is running around the yard. Peter is tired, but he is very happy. He can't wait for lunch.",
    tf: [["Peter is helping on his uncle's farm.", "T"], ["Peter is milking a cow.", "F"], ["Peter can drive a small tractor.", "T"], ["Eva can't ride a horse.", "F"], ["Their aunt is picking apples.", "T"], ["The farm has got twenty cows.", "DS"]],
    q: [["What is Peter doing right now?", "Feeding the chickens."], ["What is the uncle doing?", "Repairing a fence."], ["How does Peter feel?", "Tired but very happy."]] }
],

dt1u2: [
  { t: "Sunday mornings",
    x: "Ana always gets up late on Sundays. She usually has pancakes for breakfast with her family. She often reads a book in the garden, but today it is cold, so she is reading in the living room. Her brother never reads. He usually plays computer games, but today he is helping Dad in the kitchen. They are making soup for lunch. Ana sometimes visits her friends on Sunday afternoon. Who is she visiting today? Her best friend, Klara.",
    tf: [["Ana gets up early on Sundays.", "F"], ["The family usually has pancakes.", "T"], ["Ana is reading in the garden today.", "F"], ["Her brother never reads.", "T"], ["Dad and the brother are making soup.", "T"], ["Klara lives next door.", "DS"]],
    q: [["Why is Ana reading in the living room today?", "Because it is cold."], ["What does her brother usually do?", "He plays computer games."], ["Who is Ana visiting today?", "Klara, her best friend."]] },
  { t: "The new teacher",
    x: "We have got a new Science teacher, Ms Kos. Where does she come from? She comes from Celje. What does she teach? Science and Biology. How does she come to school? She usually takes the train, but today she is driving because the trains are late. Why do we like her? Because her lessons are never boring. When does she give tests? Usually on Mondays. What is she doing now? She is showing us a video about the ocean.",
    tf: [["Ms Kos comes from Celje.", "T"], ["She teaches Maths.", "F"], ["She usually takes the train.", "T"], ["She is taking the train today.", "F"], ["She usually gives tests on Mondays.", "T"], ["Ms Kos has got two children.", "DS"]],
    q: [["Why is she driving today?", "Because the trains are late."], ["Why do the pupils like her?", "Because her lessons are never boring."], ["What is she showing now?", "A video about the ocean."]] }
],

dt1u3: [
  { t: "The school trip",
    x: "Our class is going on a trip to Postojna Cave next Thursday. We're meeting at the school at half past seven. The bus is leaving at eight o'clock. In the morning we're visiting the cave with a guide. We're having lunch at a restaurant near the cave. In the afternoon we're going to Predjama Castle. We're coming back at five o'clock. I'm taking my camera and Mum is making sandwiches for me.",
    tf: [["The trip is next Thursday.", "T"], ["They are meeting at eight o'clock.", "F"], ["They are visiting the cave in the morning.", "T"], ["They are having lunch at school.", "F"], ["They are coming back at five o'clock.", "T"], ["The guide speaks German.", "DS"]],
    q: [["Where are they going in the afternoon?", "To Predjama Castle."], ["What time is the bus leaving?", "At eight o'clock."], ["What is Mum making?", "Sandwiches."]] },
  { t: "A visitor from London",
    x: "My cousin Sam is arriving from London on Saturday. We're picking him up at the airport at ten o'clock. On Sunday we're showing him Ljubljana and in the evening we're eating pizza by the river. On Monday Sam is coming to school with me. My teacher is preparing a short quiz about England for the class. On Tuesday we're going skiing. Sam is flying home on Wednesday morning.",
    tf: [["Sam is coming from London.", "T"], ["They are meeting Sam at the station.", "F"], ["They are eating pizza on Sunday evening.", "T"], ["Sam is going to school with the writer on Monday.", "T"], ["Sam is flying home on Thursday.", "F"], ["Sam can ski very well.", "DS"]],
    q: [["What time are they picking Sam up?", "At ten o'clock."], ["What is the teacher preparing?", "A short quiz about England."], ["What are they doing on Tuesday?", "Going skiing."]] }
],

dt1u4: [
  { t: "The camping trip",
    x: "Next month Tina and her friends are going to camp near Lake Bohinj. They are going to sleep in tents for three nights. Tina's dad gives them some rules. \"You must take warm clothes because the nights are cold. You mustn't make a fire in the forest. You have to call us every evening. You don't have to bring a lot of food because there is a shop at the camp.\" Tina is going to take her guitar.",
    tf: [["They are going to camp near Lake Bohinj.", "T"], ["They are going to sleep in a hotel.", "F"], ["They must take warm clothes.", "T"], ["They can make a fire in the forest.", "F"], ["They don't have to bring a lot of food.", "T"], ["Tina's friends can play the guitar.", "DS"]],
    q: [["How many nights are they going to stay?", "Three nights."], ["What do they have to do every evening?", "Call Tina's parents."], ["What is Tina going to take?", "Her guitar."]] },
  { t: "Library rules",
    x: "Our school library has got new rules. You must be quiet in the reading room. You mustn't eat or drink near the books. You have to show your pupil card when you borrow a book. You can keep a book for two weeks. You don't have to pay if you bring it back on time, but you have to pay one euro if you are late. Next week the librarian is going to start a reading club.",
    tf: [["You must be quiet in the reading room.", "T"], ["You can drink near the books.", "F"], ["You have to show your pupil card.", "T"], ["You can keep a book for three weeks.", "F"], ["You pay one euro if you are late.", "T"], ["The reading club is going to meet on Fridays.", "DS"]],
    q: [["What do you have to show when you borrow a book?", "Your pupil card."], ["How long can you keep a book?", "Two weeks."], ["What is the librarian going to start?", "A reading club."]] }
],

dt1u5: [
  { t: "The school fair",
    x: "Last Friday was the school fair. It was in the playground and it was sunny and warm. There were twenty stands with cakes, books and toys. My friends and I were at the cake stand. We were very busy and the chocolate cakes were the most popular. My parents were there too. Was the fair a success? Yes, it was! At the end there were no cakes left and the money was for a new school bus.",
    tf: [["The fair was last Friday.", "T"], ["The weather was rainy.", "F"], ["There were twenty stands.", "T"], ["The lemon cakes were the most popular.", "F"], ["The money was for a new school bus.", "T"], ["The writer's sister was at the fair.", "DS"]],
    q: [["Where was the fair?", "In the playground."], ["Which cakes were the most popular?", "The chocolate cakes."], ["Was the fair a success?", "Yes, it was."]] },
  { t: "My grandparents' house",
    x: "When my mum was a child, her family's house was in a small village. It wasn't big, but the garden was enormous. There were apple trees and there was a small river behind the house. Her bedroom was in the attic and it was always cold in winter. Her best friends were the neighbours' twins. Were they good at school? Not really, but they were very good at football.",
    tf: [["The house was in a small village.", "T"], ["The house was very big.", "F"], ["There were apple trees in the garden.", "T"], ["Mum's bedroom was warm in winter.", "F"], ["Her best friends were twins.", "T"], ["The twins were boys.", "DS"]],
    q: [["What was behind the house?", "A small river."], ["Where was Mum's bedroom?", "In the attic."], ["What were the twins good at?", "Football."]] }
],

dt1u6: [
  { t: "A day at the zoo",
    x: "Last Sunday we visited the zoo in Ljubljana. We arrived at ten o'clock and we stayed all day. First we watched the sea lions. Then a keeper talked to us about elephants. My little brother wanted to see the giraffes, so we walked to the other side of the zoo. We had lunch near the lake. In the afternoon it started to rain, but we didn't go home. We visited the reptile house!",
    tf: [["They visited the zoo last Sunday.", "T"], ["They arrived at eleven o'clock.", "F"], ["A keeper talked about elephants.", "T"], ["They had lunch near the lake.", "T"], ["They went home when it started to rain.", "F"], ["The brother is six years old.", "DS"]],
    q: [["What did they watch first?", "The sea lions."], ["What did the brother want to see?", "The giraffes."], ["What did they visit when it rained?", "The reptile house."]] },
  { t: "The lost cat",
    x: "On Monday our cat, Tiger, disappeared. We looked for him in the garden and in the street, but we didn't find him. My sister cried all evening. On Tuesday we printed posters and we asked the neighbours. On Wednesday morning a woman called us. She worked at the bakery and she noticed a cat in her shop. It was Tiger! He looked tired, but he was fine. Did we thank the woman? Of course, we did!",
    tf: [["Tiger disappeared on Monday.", "T"], ["They found Tiger in the garden.", "F"], ["They printed posters on Tuesday.", "T"], ["A woman called them on Wednesday.", "T"], ["Tiger was ill.", "F"], ["Tiger is a black cat.", "DS"]],
    q: [["Where did they look for Tiger first?", "In the garden and in the street."], ["Where did the woman work?", "At the bakery."], ["How did Tiger look?", "Tired, but he was fine."]] }
]

});
