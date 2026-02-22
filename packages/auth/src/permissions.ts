import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

const statement = {
  ...defaultStatements,
} as const;

export const ac = createAccessControl(statement);

const ambassador = ac.newRole({
  user: [],
  session: [],
});

const leadAmbassador = ac.newRole({
  ...adminAc.statements,
});

const eboard = ac.newRole({
  ...adminAc.statements,
});

export const roles = {
  ambassador,
  lead_ambassador: leadAmbassador,
  eboard,
};
