// ============================================================
//  PRACTICE READING TEXTS - Project 3 (class 8.b)          (written 17 Dec 2026)
//  For the Reading exercise and the reading duels; the texts in reading-8b.js stay for the printed tests only.
//  window.PRACTICE_READING[unit id] = [ { t, x, tf: [[statement, 'T' | 'F' | 'DS']], q: [[question, answer]] } ]
// ============================================================
window.PRACTICE_READING = window.PRACTICE_READING || {};
Object.assign(window.PRACTICE_READING, {

p3u1: [
  { t: "A family wedding",
    x: "Last June my cousin Petra got married. All our relatives came to the wedding, even my uncle from Australia. I was a bit nervous because I had to read a poem in the church. I didn't forget any words and my mum was very proud of me. After the ceremony we had dinner in a big restaurant. The band played until two in the morning. I danced with my stepfather and my half-brother. It was a fantastic day.",
    tf: [["Petra is the writer's cousin.", "T"], ["The uncle from Australia didn't come.", "F"], ["The writer read a poem.", "T"], ["The writer forgot some words.", "F"], ["The band played until two in the morning.", "T"], ["The restaurant was near the sea.", "DS"]],
    q: [["Why was the writer nervous?", "Because the writer had to read a poem."], ["How did Mum feel?", "Proud."], ["Who did the writer dance with?", "The stepfather and the half-brother."]] },
  { t: "The new neighbours",
    x: "Last month a new family moved into the house next to ours. On Saturday my mum invited them for lunch. The father introduced his family: his wife, their twins and the grandmother. The twins were my age and they were really friendly. Did we have a good time? Yes, we did! We played table tennis in the garden. I was surprised because one of the twins won every game. Now we walk to school together.",
    tf: [["The new family moved in last month.", "T"], ["Mum invited them for dinner.", "F"], ["The twins were friendly.", "T"], ["They played tennis in the park.", "F"], ["One twin won every game.", "T"], ["The twins are girls.", "DS"]],
    q: [["Who introduced the family?", "The father."], ["What did they play?", "Table tennis."], ["Why was the writer surprised?", "One of the twins won every game."]] }
],

p3u2: [
  { t: "A trip to Mars",
    x: "Maja wants to be an astronaut. She thinks people will travel to Mars in her lifetime. \"It will probably take seven months to get there,\" she says. \"Astronauts will live in small houses under the ground because it's very cold on Mars.\" Maja is going to study engineering at university. Next summer she is going to visit a space centre in Germany. She hopes she will meet a real astronaut there.",
    tf: [["Maja wants to be an astronaut.", "T"], ["She thinks the trip to Mars will take seven weeks.", "F"], ["It's very cold on Mars.", "T"], ["Maja is going to study medicine.", "F"], ["She is going to visit a space centre in Germany.", "T"], ["Maja's parents are engineers.", "DS"]],
    q: [["Where will astronauts live on Mars?", "In small houses under the ground."], ["What is Maja going to study?", "Engineering."], ["What does she hope?", "That she will meet a real astronaut."]] },
  { t: "Our school in 2040",
    x: "What will our school look like in 2040? I think pupils won't carry heavy bags because all books will be on tablets. Robots will probably clean the classrooms. Will there be teachers? Yes, I'm sure there will! But some lessons will happen online. Our head teacher has got a plan for next year: the school is going to put solar panels on the roof. I hope it will also get a bigger gym.",
    tf: [["The writer thinks books will be on tablets.", "T"], ["The writer thinks there won't be teachers.", "F"], ["Robots will probably clean the classrooms.", "T"], ["The school is going to put solar panels on the roof.", "T"], ["The school has already got a big gym.", "F"], ["The solar panels will cost a lot.", "DS"]],
    q: [["Why won't pupils carry heavy bags?", "All books will be on tablets."], ["What is the school going to do next year?", "Put solar panels on the roof."], ["What does the writer hope?", "That the school will get a bigger gym."]] }
],

p3u3: [
  { t: "The storm",
    x: "Last Sunday afternoon we were having lunch in the dining room when the storm started. The wind was blowing very hard and the rain was hitting the windows. Suddenly the lights went out. My little brother was crying, so Dad lit some candles. While Mum was looking for a torch in the cellar, a tree fell in our street. Nobody was hurt, but the next morning there was no school.",
    tf: [["They were having lunch when the storm started.", "T"], ["The lights went out.", "T"], ["Dad was crying.", "F"], ["Mum was looking for a torch in the attic.", "F"], ["A tree fell in their street.", "T"], ["The storm lasted for two days.", "DS"]],
    q: [["What did Dad do?", "He lit some candles."], ["Where was Mum looking for a torch?", "In the cellar."], ["What happened the next morning?", "There was no school."]] },
  { t: "A noise in the attic",
    x: "It was midnight and I was sleeping in my pyjamas when I heard a strange noise. Somebody was walking in the attic! I woke up my sister and we went up the staircase very quietly. While we were opening the door, something jumped past us. It was only our cat! It was chasing a mouse. We laughed so loudly that we woke up our parents.",
    tf: [["It was midnight.", "T"], ["The writer heard a noise in the cellar.", "F"], ["The writer woke up the sister.", "T"], ["A dog jumped past them.", "F"], ["The cat was chasing a mouse.", "T"], ["The cat caught the mouse.", "DS"]],
    q: [["What was the writer wearing?", "Pyjamas."], ["What jumped past them?", "Their cat."], ["Who did they wake up?", "Their parents."]] }
],

p3u4: [
  { t: "Finding the museum",
    x: "Luka is in London with his class. He wants to see the Science Museum, but he can't find it. He asks a police officer: \"Excuse me, how do I get to the Science Museum?\" \"Go straight on to the end of this street and turn left at the station. Walk past a big hotel and take the second street on the right. The museum is on the corner, opposite a small park.\" Luka says thank you and walks away.",
    tf: [["Luka is in London.", "T"], ["He asks a taxi driver.", "F"], ["He must turn left at the station.", "T"], ["He must take the first street on the right.", "F"], ["The museum is opposite a park.", "T"], ["The museum is free.", "DS"]],
    q: [["Which museum does Luka want to see?", "The Science Museum."], ["What does Luka walk past?", "A big hotel."], ["Where is the museum?", "On the corner, opposite a small park."]] },
  { t: "An afternoon in the city",
    x: "Yesterday I spent the afternoon in the city centre. First I visited a cathedral. The cathedral is the oldest building in the city. Then I sat in the main square and ate an ice cream next to a statue of a famous poet. In the evening I crossed the river on an old bridge and climbed a tower. From the top I saw the whole city. It was the best afternoon of my holiday.",
    tf: [["The writer visited a cathedral first.", "T"], ["The cathedral is the newest building in the city.", "F"], ["The statue is of a famous poet.", "T"], ["The writer crossed the river on a new bridge.", "F"], ["The writer climbed a tower.", "T"], ["The writer was with friends.", "DS"]],
    q: [["Where did the writer eat an ice cream?", "In the main square, next to a statue."], ["When did the writer climb the tower?", "In the evening."], ["What did the writer see from the top?", "The whole city."]] }
],

p3u5: [
  { t: "Eco heroes",
    x: "Our class has started an eco club. We have already cleaned the river bank twice and we have collected forty bags of rubbish. Have we recycled it? Yes, we have! We have also planted twenty trees near the school. Pollution is still a big problem, but we have learned a lot. Our teacher has just told us that a newspaper wants to write about our club. We are very proud.",
    tf: [["The class has started an eco club.", "T"], ["They have cleaned the river bank three times.", "F"], ["They have recycled the rubbish.", "T"], ["They have planted twenty trees.", "T"], ["A TV station wants to film them.", "F"], ["The club meets on Fridays.", "DS"]],
    q: [["How many bags of rubbish have they collected?", "Forty."], ["Where have they planted trees?", "Near the school."], ["Who wants to write about the club?", "A newspaper."]] },
  { t: "Have you ever...?",
    x: "My grandpa is seventy and he has had an amazing life. He has climbed Triglav ten times. He has been to every continent except Antarctica. He has never flown in a helicopter, but he has sailed across the Atlantic Ocean. He has met a famous actor in Paris. I have never been outside Europe, but I have already decided: one day I will travel like my grandpa.",
    tf: [["Grandpa is seventy.", "T"], ["He has climbed Triglav ten times.", "T"], ["He has been to Antarctica.", "F"], ["He has flown in a helicopter.", "F"], ["He has met a famous actor.", "T"], ["Grandpa speaks French.", "DS"]],
    q: [["Which ocean has Grandpa sailed across?", "The Atlantic Ocean."], ["Where did he meet a famous actor?", "In Paris."], ["What has the writer decided?", "To travel like Grandpa one day."]] }
],

p3u6: [
  { t: "A visit to the doctor",
    x: "Nina had a sore throat and a high fever, so her mum took her to the doctor. The doctor looked at her throat and said, \"You have a bad cold. You should stay in bed for three days and you should drink a lot of warm tea. You mustn't go to school this week. You have to take this medicine twice a day. You don't have to come back unless you feel worse.\" Nina was happy about missing her Maths test.",
    tf: [["Nina had a sore throat.", "T"], ["She had to stay in bed for a week.", "F"], ["She should drink warm tea.", "T"], ["She mustn't go to school this week.", "T"], ["She has to take the medicine three times a day.", "F"], ["Nina's mum is a nurse.", "DS"]],
    q: [["What did the doctor say Nina had?", "A bad cold."], ["How often does she have to take the medicine?", "Twice a day."], ["Why was Nina happy?", "She missed her Maths test."]] },
  { t: "Advice for a tired pupil",
    x: "Dear Ana, I'm always tired at school and I often have a headache. What should I do? Max. Dear Max, you should go to bed earlier, at least before ten. You shouldn't use your phone in bed. You must eat breakfast every morning, and you have to drink more water. You don't have to stop playing games, but you should play less. If the headaches continue, you must see a doctor. Ana.",
    tf: [["Max is always tired at school.", "T"], ["Max often has a stomach ache.", "F"], ["Ana says Max should go to bed before ten.", "T"], ["Ana says Max has to stop playing games.", "F"], ["Ana says Max must eat breakfast.", "T"], ["Max is fourteen.", "DS"]],
    q: [["What shouldn't Max do in bed?", "Use his phone."], ["What does Max have to drink more of?", "Water."], ["When must Max see a doctor?", "If the headaches continue."]] }
]

});
