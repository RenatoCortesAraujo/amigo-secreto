export const local = ["development", "test"].includes(process.env.NODE_ENV) && !process.env.VERCEL;
