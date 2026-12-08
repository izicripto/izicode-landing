// Testes das regras do Firestore do Portal Izicode, no emulador.
// Foco: dados de crianças (palavra secreta, progresso), isolamento entre escolas,
// ninguém se vincula a uma escola sem o código e ninguém ganha plano, IA ou escola
// ativa sem pagar.
//
// Rodar (da raiz do repositório, com Java e firebase-tools):
//   npm --prefix tests ci
//   firebase emulators:exec --only firestore --project demo-testes "npm --prefix tests test"
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, limit, increment } from "firebase/firestore";

let env;
// Padrão: as regras deste próprio repositório (tests/../firestore.rules).
const RULES = process.env.RULES || fileURLToPath(new URL("../firestore.rules", import.meta.url));
// O emulators:exec informa onde o emulador subiu; sem ele, a porta do firebase.json.
const [HOST, PORT] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085").split(":");

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-testes",
    firestore: { rules: readFileSync(RULES, "utf8"), host: HOST, port: Number(PORT) },
  });
});
afterAll(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const s = (p, d) => setDoc(doc(db, p), d);
    await s("schools/SC1", { name: "Escola Um", adminId: "SA1", plan: "active", studentCode: "ALU123", teacherCode: "PRO456" });
    await s("schools/SC2", { name: "Escola Dois", adminId: "SA2", plan: "active", studentCode: "ALU999", teacherCode: "PRO999" });
    await s("codigosEscola/ALU123", { schoolId: "SC1", tipo: "student", nome: "Escola Um" });
    await s("codigosEscola/PRO456", { schoolId: "SC1", tipo: "teacher", nome: "Escola Um" });
    await s("codigosEscola/PRO999", { schoolId: "SC2", tipo: "teacher", nome: "Escola Dois" });
    await s("users/SA1", { role: "school_admin", schoolId: "SC1", displayName: "Gestora Um" });
    await s("users/T1", { role: "teacher", schoolId: "SC1", displayName: "Prof Um", email: "t1@e1.com" });
    await s("users/U1", { role: "student", schoolId: "SC1", displayName: "Aluno Um" });
    await s("users/SA2", { role: "school_admin", schoolId: "SC2" });
    await s("users/T2", { role: "teacher", schoolId: "SC2" });
    await s("users/X", { role: "teacher", schoolId: null, displayName: "Qualquer", onboardingCompleted: true,
      aiUsageCount: 3, xp: 40, keys: 2, subscription: { plan: "free" } });
    // Conta nova que ainda não passou pelo onboarding (cadastro antigo grava papel 'student').
    await s("users/N", { role: "student", displayName: "Novo", email: "n@ex.com" });
    await s("classes/C1", { name: "5º A", schoolId: "SC1", teacherId: "T1", sectionCode: "TURMA1" });
    await s("classes/C2", { name: "6º B", schoolId: "SC2", teacherId: "T2", sectionCode: "TURMA2" });
    await s("classes/C1/students/S1", { name: "Ana", avatar: "gato", secret: "banana" });
    await s("classes/C2/students/S2", { name: "Beto", avatar: "cão", secret: "maçã" });
    await s("studentProgress/P1", { studentId: "student_C1_S1", challengeId: "ch1", score: 10 });
    await s("studentProgress/P2", { studentId: "student_C2_S2", challengeId: "ch1", score: 5 });
    await s("payments/PAY1", { uid: "U1", status: "paid" });
    await s("coupons/PROMO10", { desconto: 10 });
  });
});

const como = (uid, claims = {}) => (uid ? env.authenticatedContext(uid, claims).firestore() : env.unauthenticatedContext().firestore());

describe("conta qualquer que se declara professor (X)", () => {
  const X = () => como("X", { email: "x@evil.com" });
  it("não lê nem altera os alunos (palavra secreta) de nenhuma turma", async () => {
    await assertFails(getDoc(doc(X(), "classes/C1/students/S1")));
    await assertFails(getDocs(collection(X(), "classes/C1/students")));
    await assertFails(setDoc(doc(X(), "classes/C1/students/S1"), { name: "Ana", secret: "trocada" }));
  });
  it("não lista escolas, turmas e seus códigos", async () => {
    await assertFails(getDocs(collection(X(), "schools")));
    await assertFails(getDocs(query(collection(X(), "schools"), where("teacherCode", "==", "PRO456"), limit(1))));
    await assertFails(getDoc(doc(X(), "schools/SC1")));
    await assertFails(getDocs(collection(X(), "classes")));
    await assertFails(getDoc(doc(X(), "classes/C1")));
  });
  it("confere um código que conhece, mas não enumera os códigos", async () => {
    await assertSucceeds(getDoc(doc(X(), "codigosEscola/PRO456")));
    await assertFails(getDocs(collection(X(), "codigosEscola")));
  });
  it("só se vincula a uma escola com o código certo para o papel", async () => {
    await assertFails(updateDoc(doc(X(), "users/X"), { schoolId: "SC1" }));
    await assertFails(updateDoc(doc(X(), "users/X"), { schoolId: "SC1", codigoEscola: "ALU123" }));
    await assertFails(updateDoc(doc(X(), "users/X"), { schoolId: "SC2", codigoEscola: "PRO456" }));
    await assertSucceeds(updateDoc(doc(X(), "users/X"), { schoolId: "SC1", codigoEscola: "PRO456" }));
  });
  it("não lê pessoas, progresso, pagamentos nem cupons", async () => {
    await assertFails(getDoc(doc(X(), "users/T1")));
    await assertFails(getDoc(doc(X(), "studentProgress/P1")));
    await assertFails(getDoc(doc(X(), "payments/PAY1")));
    await assertFails(getDocs(collection(X(), "coupons")));
  });
  it("não se promove nem se dá plano pago", async () => {
    await assertFails(updateDoc(doc(X(), "users/X"), { role: "admin" }));
    await assertFails(updateDoc(doc(X(), "users/X"), { subscription: { plan: "pro" } }));
  });
  it("não cria turma em escola alheia", async () => {
    await assertFails(setDoc(doc(X(), "classes/CX"), { name: "x", schoolId: "SC1", teacherId: "X" }));
  });
});

describe("professor de outra escola (T2)", () => {
  const T2 = () => como("T2");
  it("não vê alunos, turma, escola, pessoas e progresso da Escola Um", async () => {
    await assertFails(getDoc(doc(T2(), "classes/C1/students/S1")));
    await assertFails(getDoc(doc(T2(), "classes/C1")));
    await assertFails(getDoc(doc(T2(), "schools/SC1")));
    await assertFails(getDoc(doc(T2(), "users/T1")));
    await assertFails(getDocs(query(collection(T2(), "users"), where("schoolId", "==", "SC1"))));
    await assertFails(getDoc(doc(T2(), "studentProgress/P1")));
  });
  it("vê a própria turma, escola e o progresso dos próprios alunos", async () => {
    await assertSucceeds(getDoc(doc(T2(), "classes/C2/students/S2")));
    await assertSucceeds(getDoc(doc(T2(), "schools/SC2")));
    await assertSucceeds(getDoc(doc(T2(), "studentProgress/P2")));
    await assertSucceeds(getDocs(query(collection(T2(), "users"), where("schoolId", "==", "SC2"))));
  });
});

describe("professor da turma (T1) e gestora da escola (SA1)", () => {
  it("professor vê e cuida dos alunos da própria turma", async () => {
    const T1 = como("T1");
    await assertSucceeds(getDocs(collection(T1, "classes/C1/students")));
    await assertSucceeds(setDoc(doc(T1, "classes/C1/students/S3"), { name: "Caio", secret: "uva" }));
    await assertSucceeds(getDoc(doc(T1, "studentProgress/P1")));
    await assertSucceeds(getDocs(query(collection(T1, "studentProgress"), where("studentId", "==", "student_C1_S1"))));
    await assertSucceeds(getDocs(query(collection(T1, "classes"), where("schoolId", "==", "SC1"))));
  });
  it("gestora vê alunos das turmas da escola e cria turma só na própria escola", async () => {
    const SA1 = como("SA1");
    await assertSucceeds(getDoc(doc(SA1, "classes/C1/students/S1")));
    await assertSucceeds(getDocs(query(collection(SA1, "users"), where("schoolId", "==", "SC1"))));
    await assertSucceeds(getDoc(doc(SA1, "schools/SC1")));
    await assertSucceeds(setDoc(doc(SA1, "classes/C9"), { name: "Nova", schoolId: "SC1", teacherId: "T1" }));
    await assertFails(setDoc(doc(SA1, "classes/C8"), { name: "Invasão", schoolId: "SC2", teacherId: "T1" }));
    await assertFails(getDoc(doc(SA1, "classes/C2/students/S2")));
  });
});

describe("aluno com token da turma", () => {
  it("vê a própria turma, não a lista de alunos com as palavras", async () => {
    const A = como("student_C1_S1", { role: "student", classId: "C1", studentId: "S1" });
    await assertSucceeds(getDoc(doc(A, "classes/C1")));
    await assertFails(getDoc(doc(A, "classes/C2")));
    await assertFails(getDocs(collection(A, "classes/C1/students")));
  });
});

describe("dono da plataforma", () => {
  it("vê e administra tudo, inclusive o índice de códigos", async () => {
    const O = como("OWN", { email: "izicripto@gmail.com", email_verified: true });
    await assertSucceeds(getDocs(collection(O, "schools")));
    await assertSucceeds(getDocs(collection(O, "classes")));
    await assertSucceeds(getDoc(doc(O, "classes/C2/students/S2")));
    await assertSucceeds(setDoc(doc(O, "codigosEscola/NOVO11"), { schoolId: "SC2", tipo: "student", nome: "Escola Dois" }));
    await assertSucceeds(getDocs(collection(O, "coupons")));
  });
  it("aluno lê o próprio pagamento", async () => {
    await assertSucceeds(getDoc(doc(como("U1"), "payments/PAY1")));
  });
});

describe("brechas fechadas na fase 1", () => {
  it("escola: criar já 'active' é negado; a demo própria, com campos fixos, é aceita", async () => {
    await env.withSecurityRulesDisabled((ctx) =>
      setDoc(doc(ctx.firestore(), "users/G"), { role: "school_admin", onboardingCompleted: true }));
    const G = como("G");
    await assertFails(setDoc(doc(G, "schools/ATIVA"), { name: "Escola Esperta", adminId: "G", plan: "active" }));
    await assertFails(setDoc(doc(G, "schools/OUTRA"), { name: "Escola Alheia", adminId: "SA1", plan: "demo" }));
    await assertFails(setDoc(doc(G, "schools/COMSEAT"), { name: "Escola Seats", adminId: "G", plan: "demo", contractedSeats: 999 }));
    await assertFails(setDoc(doc(G, "schools/COMPAGO"), { name: "Escola Paga", adminId: "G", plan: "demo", paidUntil: new Date(2030, 0, 1) }));
    await assertSucceeds(setDoc(doc(G, "schools/DEMO"), { name: "Escola Demo", adminId: "G", plan: "demo", createdAt: serverTimestamp() }));
  });

  it("escola: o gestor muda os dados cadastrais, mas não plano, vencimento, assentos, ocupantes nem códigos", async () => {
    const SA1 = como("SA1");
    await assertSucceeds(updateDoc(doc(SA1, "schools/SC1"), { name: "Escola Um Renomeada" }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { plan: "demo" }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { paidUntil: new Date(2030, 0, 1) }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { contractedSeats: { professores: 99, alunos: 999 } }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { ocupantes: ["X"] }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { studentCode: "ALU000" }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { teacherCode: "PRO000" }));
    await assertFails(updateDoc(doc(SA1, "schools/SC1"), { adminId: "X" }));
    await assertFails(updateDoc(doc(como("SA2"), "schools/SC1"), { name: "Invasão" }));
  });

  it("usuário: zerar aiUsageCount, mexer na assinatura, no plano, em xp ou chaves é negado", async () => {
    const X = como("X", { email: "x@evil.com" });
    await assertFails(updateDoc(doc(X, "users/X"), { aiUsageCount: 0 }));
    await assertFails(updateDoc(doc(X, "users/X"), { subscription: { plan: "pro" } }));
    await assertFails(updateDoc(doc(X, "users/X"), { subscription: { plan: "free", projectsCreated: 0 } }));
    await assertFails(updateDoc(doc(X, "users/X"), { "subscription.paidUntil": new Date(2030, 0, 1) }));
    await assertFails(updateDoc(doc(X, "users/X"), { "subscription.status": "active" }));
    await assertFails(updateDoc(doc(X, "users/X"), { plan: "pro" }));
    await assertFails(updateDoc(doc(X, "users/X"), { xp: 99999 }));
    await assertFails(updateDoc(doc(X, "users/X"), { keys: increment(100) }));
    await assertFails(updateDoc(doc(X, "users/X"), { badges: ["mestre"] }));
    await assertFails(updateDoc(doc(X, "users/X"), { email: "outra@pessoa.com" }));
    await assertFails(updateDoc(doc(X, "users/X"), { role: "school_admin" })); // onboarding já concluído
    await assertSucceeds(updateDoc(doc(X, "users/X"), { displayName: "Novo nome", photoURL: "https://x/y.png" }));
  });

  it("usuário: cadastro novo não nasce pago, com IA zerada nem com xp", async () => {
    const Z = como("Z", { email: "z@ex.com" });
    await assertFails(setDoc(doc(Z, "users/Z"), { role: "teacher", subscription: { plan: "pro" } }));
    await assertFails(setDoc(doc(Z, "users/Z"), { role: "teacher", aiUsageCount: -50 }));
    await assertFails(setDoc(doc(Z, "users/Z"), { role: "teacher", xp: 5000 }));
    await assertFails(setDoc(doc(Z, "users/Z"), { role: "professor-pro" }));
    await assertFails(setDoc(doc(Z, "users/Z"), { role: "teacher", email: "outra@pessoa.com" }));
    // Cadastro do site antigo (auth.js / database.js): segue aceito.
    await assertSucceeds(setDoc(doc(Z, "users/Z"), {
      uid: "Z", name: "Zé", email: "z@ex.com", role: "student", xp: 0, level: 1, keys: 10, badges: [],
      subscription: { plan: "free", status: "active", startDate: serverTimestamp(), endDate: null },
      createdAt: serverTimestamp(),
    }));
  });

  // Mesmo formato do setDoc(..., { merge: true }) de app/src/pages/onboarding.tsx.
  const onboarding = (uid, email, extra) => ({
    uid, displayName: "Fulana", email, photoURL: null, role: "teacher",
    schoolId: null, isInstitutional: false,
    onboardingCompleted: true, status: "approved", createdAt: serverTimestamp(), ...extra,
  });

  it("onboarding continua permitido: conta nova, conta antiga e com vínculo por código", async () => {
    const Novo = como("NOVO", { email: "novo@ex.com" });
    await assertSucceeds(setDoc(doc(Novo, "users/NOVO"), onboarding("NOVO", "novo@ex.com", { subject: "Ciências" }), { merge: true }));

    // Documento antigo, sem a marca de onboarding: troca o papel e vincula pelo código.
    const N = como("N", { email: "n@ex.com" });
    await assertSucceeds(setDoc(doc(N, "users/N"),
      onboarding("N", "n@ex.com", { schoolId: "SC1", codigoEscola: "PRO456", isInstitutional: true }), { merge: true }));

    // Aluno com código de aluno.
    const A = como("AL", { email: "al@ex.com" });
    await assertSucceeds(setDoc(doc(A, "users/AL"),
      onboarding("AL", "al@ex.com", { role: "student", age: "10", schoolId: "SC1", codigoEscola: "ALU123", isInstitutional: true }), { merge: true }));
  });

  it("onboarding não vira porta: código errado, papel pago ou e-mail alheio é negado", async () => {
    const N = como("N", { email: "n@ex.com" });
    await assertFails(setDoc(doc(N, "users/N"), onboarding("N", "n@ex.com", { schoolId: "SC1", codigoEscola: "ALU123" }), { merge: true }));
    await assertFails(setDoc(doc(N, "users/N"), onboarding("N", "n@ex.com", { role: "professor-pro" }), { merge: true }));
    await assertFails(setDoc(doc(N, "users/N"), onboarding("N", "outro@ex.com"), { merge: true }));
    await assertFails(setDoc(doc(N, "users/N"), onboarding("N", "n@ex.com", { subscription: { plan: "pro" } }), { merge: true }));
  });

  it("vínculo por código depois do onboarding continua permitido", async () => {
    const X = como("X", { email: "x@evil.com" });
    await assertSucceeds(updateDoc(doc(X, "users/X"), { schoolId: "SC2", codigoEscola: "PRO999" }));
  });

  it("aluno com token da turma lê e atualiza só o próprio progresso", async () => {
    const A = como("student_C1_S1", { role: "student", classId: "C1", studentId: "S1" });
    await assertSucceeds(getDoc(doc(A, "studentProgress/P1")));
    await assertSucceeds(getDocs(query(collection(A, "studentProgress"), where("studentId", "==", "student_C1_S1"))));
    await assertSucceeds(updateDoc(doc(A, "studentProgress/P1"), { score: 20 }));
    await assertFails(updateDoc(doc(A, "studentProgress/P1"), { studentId: "student_C2_S2" }));
    await assertFails(getDoc(doc(A, "studentProgress/P2")));
    await assertFails(updateDoc(doc(A, "studentProgress/P2"), { score: 0 }));
    // Claim de outra turma que não a do uid: não vale.
    const F = como("student_C1_S1", { role: "student", classId: "C2", studentId: "S1" });
    await assertFails(getDoc(doc(F, "studentProgress/P1")));
  });

  it("dono sem email_verified é tratado como conta comum", async () => {
    const O = como("OWN2", { email: "izicripto@gmail.com", email_verified: false });
    await assertFails(getDocs(collection(O, "schools")));
    await assertFails(getDocs(collection(O, "coupons")));
    await assertFails(setDoc(doc(O, "codigosEscola/NOVO22"), { schoolId: "SC2", tipo: "student", nome: "x" }));
    const SemClaim = como("OWN3", { email: "izicripto@gmail.com" });
    await assertFails(getDocs(collection(SemClaim, "schools")));
  });
});
