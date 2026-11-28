/** Website texts in English. Same shape and placeholders as es.mjs (the base). */
export default {
  lang: 'en',
  htmlLang: 'en',
  locale: 'en-US',
  name: 'English',
  paths: { home: '/en/', privacy: '/en/privacy/', terms: '/en/terms/' },

  ui: {
    skip: 'Skip to content',
    nav: { flow: 'How it works', clona: 'Clona', faq: 'FAQ', privacy: 'Privacy', terms: 'Terms' },
    language: 'Language',
    updated: 'Last updated: {updated}',
    summary: 'In short',
    contents: 'Contents',
    back: 'Back to home',
    contact: 'Contact',
    rights: '© {year} {operator}. MiMain is a fan project.',
    draft: 'Draft: web/site.local.json is missing details. Do not publish this version.',
  },

  home: {
    title: 'MiMain · Your main, your matches and your mood',
    description:
      'A free Android app that shows your League of Legends main champion, your match history and your stress level. With Clona, a pet that grows with you.',
    hero: {
      kicker: 'Free app for Android',
      h1: 'Your main, your matches and your mood, at a glance',
      lead:
        'MiMain shows your main champion, your latest matches and how your League of Legends session is going. And Clona keeps you company: a pet that grows every time you finish a match.',
      store: 'Get it on Google Play',
      storeSoon: 'Coming soon to Google Play',
      test: 'I want to try it',
      testSubject: 'I want to try MiMain',
      note: 'No ads. No passwords. Your data stays on your phone.',
      artAlt:
        'Clona in her Ancestral form: a green creature with a sprout on her head, golden armor, a runic sword and golden leaf wings.',
    },
    flow: {
      h: 'How it works',
      intro: 'No account needed: type your Riot ID and you are in.',
      sample: 'App screenshots with sample data.',
      steps: [
        {
          img: 'login',
          h: 'Type your Riot ID',
          p: 'Enter your name, tag and server, just as they appear in the LoL client. MiMain never asks for your password.',
          alt: 'Sign-in screen with the Riot ID, tag and server fields.',
        },
        {
          img: 'home',
          h: 'Meet your main',
          p: 'Your most played champion, with its art, your mastery and your Solo/Duo rank. The background takes your tier color.',
          alt: 'Main champion card with its art, mastery and rank.',
        },
        {
          img: 'history',
          h: 'Check your matches',
          p: 'Your last 20 matches, with no clutter: champion, queue, result, KDA and length. Arena included.',
          alt: 'Match history with a list of recent wins and losses.',
        },
        {
          img: 'stress',
          h: 'How do you feel?',
          p: 'Pick green, yellow or red. MiMain shows what it sees in your session, like loss streaks or hours played, and suggests a break. The choice is yours.',
          alt: 'Stress level screen with the green, yellow and red buttons.',
        },
        {
          img: 'pet',
          h: 'Look after Clona',
          p: 'She earns experience when you finish matches without going AFK, play as a team or keep the break you chose.',
          alt: 'Clona screen with her level, mood and progress.',
        },
      ],
    },
    clona: {
      h: 'Meet Clona',
      lead:
        'Clona is born as a sprout the day you install MiMain and grows with your matches. Each form brings new gear, and she never loses it.',
      points: [
        '<strong>Her level never drops.</strong> Experience only adds up.',
        '<strong>She rewards playing well, not just winning.</strong> Finishing matches without going AFK and playing as a team give more experience than winning.',
        '<strong>Her mood keeps you company.</strong> It rises and falls with your recent matches, and recovers over time.',
        '<strong>Resting counts too.</strong> If you keep the break you chose, Clona earns experience.',
      ],
      level: (n) => `Level ${n}`,
      stages: [
        { key: 'brote', name: 'Sprout', level: 1 },
        { key: 'aprendiz', name: 'Apprentice', level: 3 },
        { key: 'escudero', name: 'Squire', level: 6 },
        { key: 'guardian', name: 'Guardian', level: 10 },
        { key: 'ancestral', name: 'Ancestral', level: 15 },
      ],
    },
    principles: {
      h: 'Made for players',
      items: [
        { h: 'Free, no ads', p: 'Everything on this page is free, and the app shows no advertising.' },
        { h: 'No passwords', p: 'You only type your Riot ID. We will never ask for your Riot account password.' },
        { h: 'Your data, on your phone', p: 'Your Riot ID and Clona’s progress are stored on your phone, not on a server of ours.' },
        { h: 'Official data only', p: 'Everything comes from the official Riot Games API. No hidden data and no MMR calculators.' },
      ],
    },
    faq: {
      h: 'Frequently asked questions',
      items: [
        {
          q: 'Is MiMain made by Riot Games?',
          a: 'No. It is a fan-made app that uses the official Riot API. Riot Games does not endorse or sponsor it.',
        },
        { q: 'Does it work on iPhone?', a: 'Android only for now. The iPhone version will come later.' },
        { q: 'Which servers does it support?', a: 'LAN, LAS, NA, BR, EUW, EUNE, TR, KR, JP and OCE.' },
        {
          q: 'Why can’t I sign in with my Riot account?',
          a: 'Today MiMain only needs your Riot ID, because it uses public game data. Once Riot enables its sign-in for MiMain, you will be able to sign in with your account without typing anything.',
        },
        {
          q: 'Can the app close League of Legends?',
          a: 'No. MiMain does not touch your PC or the game. If you pick red, it signs you out of the app and reminds you to close the game yourself.',
        },
        {
          q: 'How do I delete my data?',
          a: 'Sign out in the app or clear its data in Android settings. The details are in the <a href="{privacyPath}#delete">privacy policy</a>.',
        },
      ],
    },
  },

  privacy: {
    title: 'Privacy policy',
    description: 'What data MiMain uses, where it is stored, who it is shared with and how to delete it.',
    intro: [
      'This policy explains what data <strong>MiMain</strong>, the Android app, and this website use, who it is shared with and how you can delete it.',
    ],
    summary: [
      'We do not ask you to create an account or for your Riot password.',
      'Your Riot ID and Clona’s progress are stored only on your phone.',
      'No ads, no analytics, no tracking. We do not sell data.',
      'To show your matches, the app queries the official Riot Games API through the MiMain server.',
    ],
    sections: [
      {
        id: 'controller',
        h: '1. Who is responsible',
        blocks: ['MiMain is run by {operator}, in {country}. For any privacy question, write to {emailLink}.'],
      },
      {
        id: 'data',
        h: '2. What data the app uses',
        blocks: [
          [
            '<strong>Your Riot ID and server.</strong> You type them when you sign in (for example, “Name#LAN”). Riot also returns your account’s public identifier (PUUID). They are stored on your phone so you don’t have to type them every time.',
            '<strong>Public game data</strong> for that account: summoner level, rank, champion mastery and match history. The app requests it from the Riot API when you open or refresh it, and keeps it in your phone’s memory while you use it.',
            '<strong>Clona’s progress:</strong> level, experience, mood and which matches she has already counted. It is calculated and stored only on your phone.',
            '<strong>A random installation ID:</strong> 32 random characters the app creates the first time it opens. It is not derived from your account or your phone, and it cannot tell who you are. It is used only to share the server’s request limit among installations.',
            '<strong>If you sign in with your Riot account</strong> (once Riot enables it for MiMain): you sign in on Riot’s page, not in MiMain, and Riot asks for your permission. The MiMain server receives temporary access, uses it once to learn your Riot ID, PUUID and server, and discards it without storing it. MiMain never sees your password. On your phone, the account is marked as verified.',
            '<strong>Your phone’s language and country.</strong> They are read on the phone itself to pick the app’s language and your default server. They are not sent anywhere.',
          ],
          'What you pick in “How do you feel right now?” (green, yellow or red) is not sent to any server. Clona only notes whether you kept the break or the rest, to give you experience, and that also stays on your phone.',
          'The app does not use your location, contacts, camera, microphone or files.',
        ],
      },
      {
        id: 'server',
        h: '3. What happens to your requests',
        blocks: [
          'The app does not talk to the Riot API directly: it goes through the MiMain server, which runs on Cloudflare Workers. That server adds the API key (which is never inside the app), checks that the request is one MiMain needs and forwards it to Riot. To do so, it receives:',
          [
            'the request, which includes the Riot ID or PUUID of the account you look up;',
            'your IP address, like any website;',
            'the random installation ID.',
          ],
          'With the IP and the ID, the server counts how many requests are made per minute, to stop abuse. That count is temporary and is not stored.',
          'Cloudflare keeps technical logs of each request (what was requested, when, the result and the approximate country) for up to 7 days. We use them only to find errors and abuse.',
          'Riot’s responses, which are public game data, stay in Cloudflare’s cache for up to 7 days, so the same requests are not repeated to Riot.',
        ],
      },
      {
        id: 'sharing',
        h: '4. Who it is shared with',
        blocks: [
          [
            '<strong>Riot Games</strong> receives the API requests from the MiMain server. Your phone also downloads champion images and other game data directly from Riot’s servers (Data Dragon), so Riot sees your IP for those downloads. See its <a href="https://www.riotgames.com/en/privacy-notice">privacy notice</a>.',
            '<strong>Cloudflare</strong> hosts the MiMain server and this website. See its <a href="https://www.cloudflare.com/privacypolicy/">privacy policy</a>.',
            '<strong>Google</strong>, if you install MiMain from Google Play, handles the download data under its own policies.',
          ],
          'Riot and Cloudflare may process this data outside your country, for example in the United States.',
          'We do not sell or rent data, or share it with advertisers. We would only hand it to an authority if the law requires it.',
        ],
      },
      {
        id: 'website',
        h: '5. This website',
        blocks: [
          'This website uses no cookies, no analytics, and no fonts or scripts from other sites. It only remembers in your browser the language you choose. Cloudflare, which hosts it, processes your IP to serve it to you.',
        ],
      },
      {
        id: 'retention',
        h: '6. How long data is kept',
        blocks: [
          [
            'On your phone: your Riot ID until you sign out of the app; everything else until you clear the app’s data or uninstall it.',
            'Server technical logs: up to 7 days.',
            'Cache of Riot responses: up to 7 days.',
          ],
        ],
      },
      {
        id: 'delete',
        h: '7. How to delete your data',
        blocks: [
          [
            '<strong>Signing out</strong> of MiMain forgets your Riot ID. Clona’s progress for that account stays on the phone, so you don’t lose her if you sign in again.',
            'To delete everything, go to <strong>Settings → Apps → MiMain → Storage → Clear data</strong>, or uninstall the app.',
          ],
          'MiMain does not store your data on a server of its own, so there is no account to delete. If you have questions, write to {emailLink}.',
        ],
      },
      {
        id: 'rights',
        h: '8. Your rights',
        blocks: [
          'You can ask to access, correct or delete your data, or object to its use, under the law of your country (in Peru, Personal Data Protection Law 29733). Since almost everything lives on your phone, you can do it yourself with the steps above. For anything else, write to {emailLink}. You can also contact the data protection authority in your country.',
        ],
      },
      {
        id: 'children',
        h: '9. Children',
        blocks: [
          'MiMain is not directed at children under 14. If you are younger, use it only with permission from a parent or guardian. We do not ask for your age or for data that reveals it.',
        ],
      },
      {
        id: 'changes',
        h: '10. Changes to this policy',
        blocks: [
          'If MiMain adds features that use other data (for example, signing in with your Riot account), we will update this policy before launching them and change the date above. If the change is important, we will also let you know in the app.',
        ],
      },
    ],
  },

  terms: {
    title: 'Terms of use',
    description: 'The rules for using MiMain and this website.',
    intro: [
      'These terms govern the use of <strong>MiMain</strong>, the Android app, and of this website. By using them, you accept these terms. If you do not agree, do not use MiMain.',
    ],
    sections: [
      {
        id: 'about',
        h: '1. What MiMain is',
        blocks: [
          'MiMain is a free, fan-made app that shows public data from your League of Legends account: your main champion, your match history and signs of fatigue in your session. It includes Clona, a virtual pet that grows with your matches.',
          'It is offered by {operator}, in {country}. Contact: {emailLink}.',
        ],
      },
      {
        id: 'riot',
        h: '2. Relationship with Riot Games',
        blocks: [
          'MiMain is not endorsed by Riot Games and does not reflect its views. League of Legends, Riot Games and their marks belong to Riot Games, Inc. MiMain uses the official Riot API under Riot’s developer policies.',
          'To use MiMain you need a League of Legends account and must follow <a href="https://www.riotgames.com/en/terms-of-service">Riot’s terms of service</a>.',
        ],
      },
      {
        id: 'use',
        h: '3. Acceptable use',
        blocks: [
          'You may use MiMain for personal, non-commercial purposes. You may not:',
          [
            'automate requests, get around the limits or use the MiMain server for anything other than the app;',
            'try to obtain the Riot API key or attack the server;',
            'use MiMain to harass, single out or harm other players;',
            'copy, sell or redistribute the app, its art or Clona without permission.',
          ],
          'If someone abuses the service, we may limit or cut off their access.',
        ],
      },
      {
        id: 'game-data',
        h: '4. Game data',
        blocks: [
          'The data comes from the Riot API. It may arrive late, contain errors or stop being available if Riot changes its API or its rules. MiMain does not guarantee that it is always complete or up to date.',
          'As on other stats sites, anyone can look up a Riot ID, because it is public game data. MiMain does not show hidden data or calculate MMR.',
        ],
      },
      {
        id: 'wellbeing',
        h: '5. Stress level and Clona',
        blocks: [
          'The stress level and the app’s tips are general wellbeing suggestions. They are not a diagnosis or medical or psychological advice, and they do not replace a health professional. You decide whether to keep playing: MiMain never decides for you.',
          'MiMain cannot close League of Legends on your PC. If you pick red, the app signs you out of MiMain and reminds you to close the game.',
          'If stress, anxiety or frustration become frequent, seek professional support.',
          'Clona is a game inside the app. Her level and experience have no monetary value, cannot be redeemed and do not affect your Riot account.',
        ],
      },
      {
        id: 'ip',
        h: '6. Intellectual property',
        blocks: [
          'The MiMain name, the app’s code, this website and Clona’s design belong to {operator}. League of Legends art, names and data belong to Riot Games and are used under its policies for fan content.',
        ],
      },
      {
        id: 'warranty',
        h: '7. No warranty',
        blocks: [
          'MiMain is provided “as is” and “as available”, without warranties of any kind, to the extent the law allows. It may have errors, pauses or stop working.',
        ],
      },
      {
        id: 'liability',
        h: '8. Liability',
        blocks: [
          'To the extent the law allows, {operator} is not liable for indirect damages or for losses arising from the use of MiMain, such as matches, LP or decisions made based on the app. Nothing here limits your rights under consumer protection law.',
        ],
      },
      {
        id: 'changes',
        h: '9. Changes and end of service',
        blocks: [
          'We may change these terms. If the change is important, we will let you know in the app or on this website before it takes effect. We may also change MiMain or stop offering it at any time.',
        ],
      },
      {
        id: 'law',
        h: '10. Governing law and contact',
        blocks: [
          'These terms are governed by the laws of {country}. Before any claim, write to {emailLink}: we will try to resolve it in good faith.',
          'How your data is used is explained in the <a href="{privacyPath}">privacy policy</a>.',
        ],
      },
    ],
  },
};
