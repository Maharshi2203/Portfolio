import type { Content } from './types'

/**
 * ALL personal content lives in this file.
 *
 * Everything in [SQUARE BRACKETS] is a placeholder to replace.
 * Links and images start as null, and stay hidden until you fill them in:
 *   liveUrl: 'https://...'
 *   image: { src: '/images/project-1.webp', alt: 'What the image shows' }
 * Put photos of any size in the photos folder and run: npm run images
 * It shrinks them into public/images. Preview videos go in public/videos.
 * After adding links, run: npm run check-links
 */
export const content: Content = {
  // The finished site's address, such as 'https://your-name.com'. On Vercel it can stay null.
  siteUrl: null,

  profile: {
    name: 'Maharshi Mehta',
    role: 'Full Stack & AI Developer',
    tagline: 'I build web apps and AI tools with Python and JavaScript.',
    bio: [
      'I’m a Computer Science and Engineering student at Indus University in Ahmedabad, graduating in May 2027.',
      'I build full stack web apps with Python, JavaScript, REST APIs and SQL databases. I interned as a full stack developer at Happieloop Technologies, and worked as an application developer on Sattys, an e-commerce app.',
      'I also work on machine learning and AI, from preparing data and training models to building apps on large language models.',
      'I’m looking for an AI and machine learning internship.',
    ],
  },

  // What the person at the gate says, out loud and in a caption.
  greeter: {
    welcome:
      'Hello, and welcome to the park! Come on in. The fountain is straight ahead, and you can ride the Ferris wheel for the best view. Enjoy your day!',
    lines: [
      'Good to see you! Open the map if you ever get lost.',
      'If your feet get tired, the buggy is parked just inside the gate.',
      'Try the games on the left. Good scores win tickets.',
      'The post office is the place to leave me a message.',
      'Cross the bridge to the far side of the pond, or fly over it on the zip line.',
      'The story house is open. Walk in and look around the rooms!',
      'Stay for the evening! Press Night at the top, and everything lights up.',
      'There are three secrets hidden in the park. Your passport has the clues.',
    ],
    lead: 'Follow me! I’ll show you to the {place}.',
    arrive: 'Here we are, the {place}. Have fun!',
  },

  skillGroups: [
    { id: 'frontend', title: 'Frontend', skills: ['HTML', 'CSS', 'JavaScript', 'Responsive design'] },
    { id: 'backend', title: 'Backend', skills: ['Python', 'Flask', 'FastAPI', 'REST API design'] },
    { id: 'databases', title: 'Databases', skills: ['MySQL', 'SQL', 'MongoDB'] },
    {
      id: 'machine-learning',
      title: 'Machine learning',
      skills: ['scikit-learn', 'pandas', 'NumPy', 'Feature engineering', 'Model evaluation'],
    },
    {
      id: 'ai',
      title: 'AI and computer vision',
      skills: ['LLM API integration', 'Prompt engineering', 'OpenCV', 'face_recognition', 'NLTK'],
    },
    { id: 'tools', title: 'Languages and tools', skills: ['C', 'C++', 'Java', 'Git', 'GitHub', 'Vercel'] },
  ],

  // Paste the address of each live app into its liveUrl, and its code into codeUrl.
  projects: [
    {
      id: 'sattys',
      title: 'Sattys',
      description:
        'A shopping app for food ingredients and kitchen essentials, on Google Play. People browse by category, pick a pack or a box, save delivery addresses and order.',
      myRole: 'I worked on both the frontend and the backend, and tested the app from end to end.',
      tech: ['Android', 'E-commerce', 'REST API', 'Database'],
      liveUrl: 'https://play.google.com/store/apps/details?id=com.sattys.app',
      embed: false,
      codeUrl: null,
      image: {
        src: '/images/sattys.webp',
        alt: 'The Sattys logo beside two screens of the app, showing products and pack sizes',
      },
      video: null,
    },
    {
      id: 'travel-agent-ai',
      title: 'Travel Agent AI',
      description:
        'Give it a place, a budget and a number of days, and it plans the trip day by day while keeping the cost within the budget.',
      myRole:
        'I built it with two teammates. My work included the login and database, the dashboard, the map and the emails.',
      tech: ['React', 'TypeScript', 'Gemini API', 'Supabase', 'Leaflet'],
      liveUrl: 'https://travelagentai-sh.vercel.app/',
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/VoyageAgent-AI',
      image: {
        src: '/images/travel-agent-ai.webp',
        alt: 'The trip planner, with boxes for the destination, budget and number of days',
      },
      video: null,
    },
    {
      id: 'she-bakes',
      title: 'She Bakes',
      description:
        'A website for a home bakery. Visitors browse cakes, cupcakes, brownies and cookies, design a custom cake, and order for pickup on WhatsApp.',
      myRole: '',
      tech: ['Next.js', 'Vercel'],
      liveUrl: 'https://www.shebakes.shop/',
      embed: false,
      codeUrl: null,
      image: {
        src: '/images/she-bakes.webp',
        alt: 'The She Bakes home page, with a birthday cake and the words Freshly baked, made for your moments',
      },
      video: null,
    },
    {
      id: 'mehfil',
      title: 'Mehfil',
      description:
        'Event ticket booking. People search events and book seats, and the booking rules hold even when many people go for the last seats at once.',
      myRole:
        'I set the brief, the architecture and the business rules, and built it test-first with Claude Code, an AI coding assistant.',
      tech: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Prisma'],
      liveUrl: null,
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/Maharshi_incubyte',
      image: {
        src: '/images/mehfil.webp',
        alt: 'The Mehfil home page, with a featured concert and a list of upcoming events',
      },
      video: null,
    },
    {
      id: 'meetmind-ai',
      title: 'MeetMind AI',
      description:
        'Turns a meeting transcript into decisions, risks and action items. Each one links back to the words in the transcript that support it.',
      myRole: 'I built the website, the server and the AI step that reads the transcript.',
      tech: ['React', 'Node.js', 'Express', 'MySQL', 'Prisma', 'Gemini API'],
      liveUrl: null,
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/Project-Ai-meeting-',
      image: {
        src: '/images/meetmind-ai.webp',
        alt: 'The MeetMind AI logo: a microphone, speech bubbles and a document',
      },
      video: null,
    },
    {
      id: 'receipt-app',
      title: 'Receipt App',
      description:
        'Issues and shares receipts for one organisation. Admins issue, cancel and reissue them, and members see and download their own.',
      myRole: 'I built the website, the server and the Android app.',
      tech: ['TypeScript', 'MongoDB', 'Android'],
      liveUrl: 'https://receipt-generator-dm.vercel.app/',
      embed: false,
      codeUrl: 'https://github.com/Maharshi2203/Receipt-Generator-DM-',
      image: { src: '/images/receipt-app.webp', alt: 'The sign-in page of the receipt app' },
      video: null,
    },
    {
      id: 'smart-attendance',
      title: 'Smart Attendance System',
      description:
        'A desktop app that recognises several faces at once from a live camera, logs attendance and exports it to Excel.',
      myRole: 'My version of an open-source project by Karthigaiselvam R.',
      tech: ['Python', 'OpenCV', 'CustomTkinter'],
      liveUrl: null,
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/Smart_Attendance',
      image: { src: '/images/smart-attendance.webp', alt: 'The home screen of the attendance app' },
      video: null,
    },
    {
      id: 'resume-analyser',
      title: 'Resume Analyser',
      description:
        'A desktop app that compares a PDF resume with a job description, gives a match score and suggests improvements.',
      myRole: 'I built the PDF reading, the skill matching, the scoring and the window.',
      tech: ['Python', 'scikit-learn', 'PyPDF2', 'Tkinter', 'NLP'],
      liveUrl: null,
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/Resume-Analyser-mini-project-',
      image: {
        src: '/images/resume-analyser.webp',
        alt: 'Illustration of the Resume Analyser: a resume being scanned, a match score and the skills found',
      },
      video: null,
    },
    {
      id: 'skill-swap',
      title: 'Skill Swap Platform',
      description:
        'A place where people list the skills they can teach and the ones they want to learn, then swap with each other.',
      myRole: 'I built the responsive pages for listings, search and swap requests.',
      tech: ['HTML', 'CSS', 'JavaScript'],
      liveUrl: null,
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/Skill-Swap',
      image: {
        src: '/images/skill-swap.webp',
        alt: 'The Skill Swap home page, with the words Trade your skills, grow together',
      },
      video: null,
    },
    {
      id: 'finance-tracker',
      title: 'Finance Tracker',
      description:
        'Tracks income, expenses and balance. It was a data structures project, with the core logic in C++ behind a web page.',
      myRole: 'I built the C++ logic and the web page.',
      tech: ['C++', 'HTML', 'CSS', 'JavaScript'],
      liveUrl: null,
      embed: true,
      codeUrl: 'https://github.com/Maharshi2203/finance_tracker_project',
      image: {
        src: '/images/finance-tracker.webp',
        alt: 'The finance dashboard, with totals and recent transactions',
      },
      video: null,
    },
    {
      id: 'password-strength',
      title: 'Password Strength Checker',
      description:
        'A machine learning model that rates a password as weak, medium or strong from features such as length, variety and common patterns.',
      myRole:
        'I designed the features, and trained and compared logistic regression and random forest models.',
      tech: ['Python', 'scikit-learn', 'pandas', 'Flask'],
      liveUrl: null,
      embed: true,
      codeUrl: null,
      image: {
        src: '/images/password-strength.webp',
        alt: 'Illustration of the Password Strength Checker rating a hidden password as strong',
      },
      video: null,
    },
  ],

  // Experience first, then education. Set start or end to null to leave the dates out.
  timeline: [
    {
      id: 'happieloop',
      kind: 'experience',
      title: 'Full Stack Developer Intern',
      organisation: 'Happieloop Technologies',
      start: null,
      end: null,
      achievement:
        'Built and integrated REST API endpoints, connected them to frontend pages and databases, and fixed problems across the stack.',
    },
    {
      id: 'sattys-developer',
      kind: 'experience',
      title: 'Application Developer',
      organisation: 'Sattys',
      start: null,
      end: null,
      achievement:
        'Developed a complete e-commerce app across frontend and backend, with product, cart and order features.',
    },
    {
      id: 'indus-university',
      kind: 'education',
      title: 'B.Tech, Computer Science & Engineering',
      organisation: 'Indus University, Ahmedabad',
      start: 'July 2023',
      end: 'May 2027',
      achievement:
        'Coursework in software development, data structures and algorithms, machine learning, and probability and statistics.',
    },
    {
      id: 'royal-technosoft',
      kind: 'education',
      title: 'Programming Skills Development',
      organisation: 'Royal Technosoft Pvt. Ltd., Ahmedabad',
      start: 'June 2024',
      end: 'present',
      achievement:
        'Hands-on training in Python, C, C++, SQL, and building AI and machine learning apps in Python.',
    },
  ],

  // The first five get the big frames in Memory Lane. A date is optional: date: 'April 2026'
  memories: [
    {
      id: 'devfest',
      caption: 'At DevFest Gandhinagar',
      photo: {
        src: '/images/devfest.webp',
        alt: 'Maharshi with arms folded in front of the DevFest Gandhinagar backdrop',
      },
    },
    {
      id: 'open-source-day',
      caption: 'Thumbs up at Open Source Day 2026',
      photo: {
        src: '/images/open-source-day.webp',
        alt: 'Maharshi giving a thumbs up in front of the Open Source Day 2026 wall of names',
      },
    },
    {
      id: 'friends',
      caption: 'With friends at Indus University',
      photo: {
        src: '/images/friends.webp',
        alt: 'Four friends in white shirts and university lanyards, smiling and giving a thumbs up',
      },
    },
    {
      id: 'odoo-gate',
      caption: 'Arriving at Odoo Community Days',
      photo: {
        src: '/images/odoo-gate.webp',
        alt: 'The entrance arch of Odoo Community Days, under a tall bridge tower',
      },
    },
    {
      id: 'aws-community-day',
      caption: 'AWS Community Day Ahmedabad',
      photo: {
        src: '/images/aws-community-day.webp',
        alt: 'A big purple screen with the words AWS Community Day Ahmedabad',
      },
    },
    {
      id: 'open-source-day-badge',
      caption: 'My Open Source Day badge',
      photo: {
        src: '/images/open-source-day-badge.webp',
        alt: 'An Open Source Day 2026 attendee badge with Maharshi’s name and photo',
      },
    },
    {
      id: 'devfest-team',
      caption: 'Everyone on stage at DevFest',
      photo: {
        src: '/images/devfest-team.webp',
        alt: 'A line of people on stage under a large DevFest Gandhinagar screen',
      },
    },
    {
      id: 'odoo-stage',
      caption: 'The main stage at Odoo Community Days',
      photo: {
        src: '/images/odoo-stage.webp',
        alt: 'A large hall of people watching the Odoo Community Days stage',
      },
    },
    {
      id: 'tic-tech-toe',
      caption: 'Heads down at Tic Tech Toe',
      photo: {
        src: '/images/tic-tech-toe.webp',
        alt: 'A lecture hall of people at their laptops, with a Tic Tech Toe poster on the wall',
      },
    },
    {
      id: 'odoo-booths',
      caption: 'Around the booths at Odoo Community Days',
      photo: { src: '/images/odoo-booths.webp', alt: 'Visitors walking between purple exhibition booths' },
    },
    {
      id: 'devfest-speaker',
      caption: 'Listening to a DevFest speaker',
      photo: {
        src: '/images/devfest-speaker.webp',
        alt: 'A speaker on stage beside a slide about building user experiences',
      },
    },
    {
      id: 'devfest-talk',
      caption: 'A full house at DevFest',
      photo: {
        src: '/images/devfest-talk.webp',
        alt: 'A speaker in front of a slide of overlapping blue circles, seen from the crowd',
      },
    },
    {
      id: 'devfest-mobile',
      caption: 'A mobile development talk at DevFest',
      photo: {
        src: '/images/devfest-mobile.webp',
        alt: 'A Mobrio Studio slide on a big screen in a dark hall',
      },
    },
    {
      id: 'blue-sky',
      caption: 'Blue sky and a quiet walk',
      photo: {
        src: '/images/blue-sky.webp',
        alt: 'A wide stone path between trees under a bright, cloudy sky',
      },
    },
  ],

  contact: {
    // From formspree.io: create a form, then copy the end of its address (after /f/).
    formId: 'mjyrzzlr',
    // Shown above the form. null hides it.
    note: 'I’m available for freelance work. Need a website, a web app or an AI tool? Tell me about your project, and I’ll get back to you.',
    email: 'maharshinmehta@gmail.com',
    linkedin: 'https://www.linkedin.com/in/maharshi-mehta-7851b7287/',
    github: 'https://github.com/Maharshi2203',
  },

  resume: null,
  funFacts: ['I speak English, Hindi and Gujarati.'],
}
