import "server-only";
import { getDb } from "@/lib/data/sqlite/db";
import { nextEmployeeId, type Employee, type EmployeeRepository } from "@/lib/data/employee-repository";

type EmployeeRow = { id: string; name: string; card_seq: number; active: number };

function rowToEmployee(row: EmployeeRow): Employee {
  return { id: row.id, name: row.name, cardSeq: row.card_seq, active: row.active === 1 };
}

function requireFound(employee: Employee | null, id: string): Employee {
  if (!employee) throw new Error(`employee not found: ${id}`);
  return employee;
}

function getById(id: string): Employee | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id, name, card_seq, active FROM employees WHERE id = ?")
    .get(id) as EmployeeRow | undefined;
  return row ? rowToEmployee(row) : null;
}

export const sqliteEmployeeRepository: EmployeeRepository = {
  async list() {
    const db = getDb();
    const rows = db
      .prepare("SELECT id, name, card_seq, active FROM employees ORDER BY id")
      .all() as EmployeeRow[];
    return rows.map(rowToEmployee);
  },

  async get(id) {
    return getById(id);
  },

  async create({ name }) {
    const db = getDb();
    const existingIds = db.prepare("SELECT id FROM employees").all() as { id: string }[];
    const id = nextEmployeeId(existingIds);
    db.prepare("INSERT INTO employees (id, name, card_seq, active) VALUES (?, ?, 1, 1)").run(id, name);
    return { id, name, cardSeq: 1, active: true };
  },

  async updateName(id, name) {
    const db = getDb();
    db.prepare("UPDATE employees SET name = ? WHERE id = ?").run(name, id);
    return requireFound(getById(id), id);
  },

  async bumpCardSeq(id) {
    const db = getDb();
    db.prepare("UPDATE employees SET card_seq = card_seq + 1 WHERE id = ?").run(id);
    return requireFound(getById(id), id);
  },

  async setActive(id, active) {
    const db = getDb();
    db.prepare("UPDATE employees SET active = ? WHERE id = ?").run(active ? 1 : 0, id);
    return requireFound(getById(id), id);
  },
};
