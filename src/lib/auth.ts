import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma, realPrisma, simulationPrisma } from "@/lib/prisma";
import { logActivity } from "@/lib/audit-log";
import { authorizeSimulation } from "@/lib/simulation";

type ExtendedUser = {
  username: string;
  role: string;
  mustChangePassword: boolean;
  accentColor: string | null;
  editorMode: boolean;
  avatarUrl: string | null;
  permissionsJson: string;
  sim?: boolean;
};

export const authOptions: AuthOptions = {
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Identifiants",
      credentials: {
        username: { label: "Identifiant", type: "text" },
        password: { label: "Mot de passe", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;

        const login = credentials.username.trim().toLowerCase();
        // Toujours la VRAIE base ici (personne n'est encore connecté).
        const agent = await realPrisma.agent.findUnique({ where: { loginHandle: login } });

        // Pas un vrai agent → peut-être un compte « simulation » (managers légaux).
        if (!agent) {
          const simAgent = await authorizeSimulation(login, credentials.password);
          if (!simAgent) return null;
          const simName = `${simAgent.firstName} ${simAgent.lastName}`;
          await simulationPrisma()
            ?.auditLog.create({
              data: {
                actorId: simAgent.id,
                actorName: simName,
                action: "LOGIN",
                entityType: "Agent",
                entityId: simAgent.id,
                summary: `${simName} s'est connecté(e) (simulation)`,
              },
            })
            .catch(() => {});
          return {
            id: simAgent.id,
            name: simName,
            username: simAgent.loginHandle,
            role: simAgent.role,
            mustChangePassword: false,
            accentColor: simAgent.accentColor,
            editorMode: simAgent.editorMode,
            avatarUrl: simAgent.avatarUrl,
            permissionsJson: simAgent.permissionsJson,
            sim: true,
          };
        }
        if (!agent.active) return null;

        const valid = await bcrypt.compare(credentials.password, agent.passwordHash);
        if (!valid) return null;

        const actorName = `${agent.firstName} ${agent.lastName}`;
        await logActivity({
          actorId: agent.id,
          actorName,
          action: "LOGIN",
          entityType: "Agent",
          entityId: agent.id,
          summary: `${actorName} s'est connecté(e)`,
        });

        return {
          id: agent.id,
          name: `${agent.firstName} ${agent.lastName}`,
          username: agent.loginHandle,
          role: agent.role,
          mustChangePassword: agent.mustChangePassword,
          accentColor: agent.accentColor,
          editorMode: agent.editorMode,
          avatarUrl: agent.avatarUrl,
          permissionsJson: agent.permissionsJson,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        const extended = user as unknown as ExtendedUser;
        token.id = user.id;
        token.username = extended.username;
        token.role = extended.role;
        token.mustChangePassword = extended.mustChangePassword;
        token.accentColor = extended.accentColor;
        token.editorMode = extended.editorMode;
        token.avatarUrl = extended.avatarUrl;
        token.permissionsJson = extended.permissionsJson;
        token.sim = extended.sim === true;
      }
      if (trigger === "update" && token.id) {
        const fresh = await prisma.agent.findUnique({ where: { id: token.id as string } });
        if (fresh) {
          token.accentColor = fresh.accentColor;
          token.editorMode = fresh.editorMode;
          token.mustChangePassword = fresh.mustChangePassword;
          token.avatarUrl = fresh.avatarUrl;
          token.permissionsJson = fresh.permissionsJson;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as Record<string, unknown>).id = token.id;
        (session.user as Record<string, unknown>).username = token.username;
        (session.user as Record<string, unknown>).role = token.role;
        (session.user as Record<string, unknown>).mustChangePassword = token.mustChangePassword;
        (session.user as Record<string, unknown>).accentColor = token.accentColor;
        (session.user as Record<string, unknown>).editorMode = token.editorMode;
        (session.user as Record<string, unknown>).avatarUrl = token.avatarUrl;
        (session.user as Record<string, unknown>).permissionsJson = token.permissionsJson;
        (session.user as Record<string, unknown>).sim = token.sim === true;
      }
      return session;
    },
  },
};
