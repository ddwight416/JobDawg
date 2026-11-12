import type { DefaultSession } from "next-auth";

/** Adds the user id to the nextauth session */
// default session only has name, email & image
// id lets the api routes check who owns an opportunity
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  } // Session
} // module
