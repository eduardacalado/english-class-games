import { randomInt } from 'node:crypto';

export const interviewQuestions = {
  4: [
    'Welcome! How are you feeling tonight?',
    'What is life like in District 4?',
    'Do you enjoy swimming and fishing?',
    'What is your greatest talent?',
    'What is your favorite weapon?',
    'Are you afraid of anything in the arena?',
    'Do you have any friends among the other tributes?',
    'Which district do you think is your biggest rival?',
    'Do you prefer to work alone or with a team?',
    'What makes you different from the other tributes?',
    'Is there someone special waiting for you back home?',
    'What is the first thing you will do if you win the Hunger Games?',
    'Why should the audience support you?',
    'Do you have a special message for the people of District 4?',
    'And finally, tell us… do you think you can win the Hunger Games?',
  ],
  7: [
    'Welcome! Are you excited to be here tonight?',
    'What is life like in District 7?',
    'Do you enjoy working with wood?',
    'Are you good at climbing trees?',
    'How strong are you?',
    'What is your favorite weapon? An axe, perhaps?',
    'Do you feel comfortable in the forest?',
    'What is your greatest weakness?',
    'What survival skills do you have?',
    'Which tribute do you think is your biggest rival?',
    'Are you planning to make any alliances?',
    'What do you miss most about your district?',
    'Who inspires you to keep fighting?',
    'What would you do with the prize money?',
    'And finally, why should the Capitol believe that you will be our next victor?',
  ],
  9: [
    'Welcome! How are you feeling tonight?',
    'What is life like in District 9?',
    'Do you enjoy working in the grain fields?',
    'What is your greatest talent?',
    'Are you good at running?',
    'What is your favorite weapon?',
    'How has life in District 9 prepared you for the arena?',
    'Do you think the other tributes underestimate you?',
    'What is your biggest fear?',
    'Are you planning to make friends or compete alone?',
    'What will you miss most about your home?',
    'Is there someone you want to make proud?',
    'Why should the sponsors choose you?',
    'What is your biggest dream if you win the Hunger Games?',
    'And finally, are you ready to surprise everyone in the Capitol?',
  ],
};

export function drawInterview(district, pick = randomInt) {
  const pool = [...interviewQuestions[district]];
  return Array.from({ length: 5 }, () => pool.splice(pick(pool.length), 1)[0]);
}
