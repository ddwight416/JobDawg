import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { CredentialsSignin } from "next-auth";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import connectMongoDB from "./config/mongodb";
import User from "./models/userSchema";

class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

/** Creates the nextauth instance */

// exports the handlers, auth() for the session, signIn & signOut for the actions
export const {
  handlers: { GET, POST },
  auth,
  signIn,
  signOut,
} = NextAuth({
  ...authConfig,
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      }, // credentials

      // runs on login, return a user to log in or null to fail
      async authorize(credentials) {
        // both fields have to be sent
        if (!credentials?.email || !credentials?.password) {
          console.log("Login failed: missing email or password");
          return null;
        } // if
        const email = (credentials.email as string).toLowerCase().trim();
        const password = credentials.password as string;

        try {
          // connect to the db
          await connectMongoDB();

          // findOne() resolves to the user or null
          const user = await User.findOne({ email });
          if (!user) {
            console.log("Login failed: no user with email", email);
            return null;
          } // if

          // Accounts created before verification was added have no flag; preserve their access.
          if (user.emailVerified === false) throw new EmailNotVerifiedError();

          // compare the typed pass w the bcrypt hash
          const isMatch = await bcrypt.compare(password, user.password);
          if (!isMatch) {
            console.log("Login failed: wrong password for", email);
            return null;
          } // if

          // success, this goes to the jwt() callback
          return {
            id: user._id.toString(),
            name: user.username,
            email: user.email,
          };
        } catch (error) {
          if (error instanceof CredentialsSignin) throw error;
          // db error also means no login
          console.error("Error during authorize():", error);
          return null;
        } // catch
      }, // authorize
    }),
  ],
}); // NextAuth
