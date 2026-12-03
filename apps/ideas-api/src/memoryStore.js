// In-memory store: used by the tests and for running the API locally without a database.
export function createMemoryStore({ ideas = [] } = {}) {
    const users = new Map();
    return {
        async upsertUser({ email, name, picture }, now) {
            const key = email.toLowerCase();
            const found = users.get(key);
            if (found) {
                found.lastLoginAt = now;
                found.name = name ?? found.name;
                return { user: { ...found }, created: false };
            }
            const user = { email: key, name: name ?? null, picture: picture ?? null, createdAt: now, lastLoginAt: now };
            users.set(key, user);
            return { user: { ...user }, created: true };
        },
        async findUser(email) {
            const found = users.get(String(email).toLowerCase());
            return found ? { ...found } : null;
        },
        async listIdeas() {
            return ideas;
        },
        users: () => [...users.values()].map((u) => ({ ...u })),
        removeUser: (email) => users.delete(email.toLowerCase()),
    };
}
