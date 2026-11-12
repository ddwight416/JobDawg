import type { NextAuthConfig } from "next-auth";

/** Base nextauth settings */

// auth.ts spreads this in & adds the credentials provider
export const authConfig: NextAuthConfig = {
  // keep the session in an encrypted jwt cookie
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // logged in for 7 days
  },

  // trust the host header, npm start throws UntrustedHost without it
  trustHost: true,

  // use our own /login page
  pages: {
    signIn: "/login",
  },

  // providers get added in auth.ts
  providers: [],

  callbacks: {
    // runs when the token is made or read, copies the id & username in on login
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.name = user.name;
      } // if
      return token;
    }, // jwt

    // decides what auth() sees
    async session({ session: sess, token }) {
      if (sess.user) {
        sess.user.id = (token.id as string) ?? token.sub ?? "";
        sess.user.name = token.name ?? sess.user.name;
      } // if
      return sess;
    }, // session

  }, // callbacks
  
}; // authConfig
