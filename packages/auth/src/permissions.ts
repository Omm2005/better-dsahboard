import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

const statement = {
  ...defaultStatements,
} as const;

export const ac = createAccessControl(statement);

const member = ac.newRole({
  user: [],
  session: [],
});

const eboard = ac.newRole({
  ...adminAc.statements,
});

export const roles = {
  member,
  eboard,
};
