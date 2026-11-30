// Local-only mock API for visual testing. No network, no real data.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const ROOT = 'C:/Users/Investagor/Documents/GitHub/MERN-Project-frontend/frontend';
const me = { _id: 'u1', firstName: 'Testy', lastName: 'McTesterson', login: 'testuser', email: 'test.user@example.test', role: 'admin', token: 't' };
const other = { _id: 'u2', firstName: 'Ada', lastName: 'Lovelace', login: 'ada' };

const decks = [
  { _id: 'd1', deckName: 'Organic Chemistry Reaction Mechanisms', description: 'Nucleophilic substitution, elimination and addition reactions for midterm two', numCards: 4, userId: 'u1', averageDifficulty: 3.4, ratingStats: { averageDifficulty: 3.4, ratingCount: 7 } },
  { _id: 'd2', deckName: 'Spanish Vocab', description: 'Week 3', numCards: 12, userId: 'u2', averageDifficulty: 0, ratingStats: { averageDifficulty: 0, ratingCount: 0 } },
];
const cls = { _id: 'c1', name: 'CHM 2210 Organic Chemistry I', description: 'Section 0003, Tuesdays and Thursdays', classCode: 'ABC123', owner: 'u1', members: [me, other], decks };

const cards = [
  { _id: 'k1', index: 0, front: 'What is the rate-determining step of an SN1 reaction, and why does solvent polarity matter?', back: 'Formation of the carbocation. Polar protic solvents stabilize the carbocation and the leaving group.', createdBy: me, helpfulnessStats: { upvotes: 5, downvotes: 1, helpfulnessPercentage: 83, userVote: 'up' } },
  { _id: 'k2', index: 1, front: 'Zaitsev rule', back: 'The more substituted alkene is the major product.', createdBy: other, helpfulnessStats: { upvotes: 1, downvotes: 3 } },
  { _id: 'k3', index: 2, front: 'Short', back: 'Answer', createdBy: other, helpfulnessStats: {} },
  { _id: 'k4', index: 3, front: 'Markovnikov', back: 'H adds to the carbon with more H.', createdBy: me, helpfulnessStats: { upvotes: 2, downvotes: 2 } },
];

function mock() {
  return {
    name: 'mock-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url.split('?')[0];
        const send = (body) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
        if (url.startsWith('/classes/user/')) return send({ classes: [cls, { ...cls, _id: 'c2', name: 'SPN 1120', description: '', owner: 'u2', decks: [decks[1]] }] });
        if (url.startsWith('/classes/')) return send({ class: cls });
        if (/^\/decks\/[^/]+$/.test(url)) return send({ deck: decks[0], cards, ratingStats: { averageDifficulty: 3.4, ratingCount: 7, userDifficulty: 3 } });
        if (url === '/users') return send([me, other, { ...other, _id: 'u3', login: 'disabled.person.with.long.login', email: 'a.very.long.email.address@university.example.test', isDisabled: true, role: 'user' }]);
        next();
      });
    },
  };
}

export default defineConfig({ root: ROOT, plugins: [mock(), react()], server: { port: 3100, strictPort: true } });
