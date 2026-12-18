/**
 * Verificação criptográfica BLS12-381 da rede quicknet do drand (esquema bls-unchained-g1-rfc9380).
 * Node.js 18+, zero dependências externas.
 */
import { createHash } from 'node:crypto';

const P = 0x1a0111ea397fe69a4b1ba7b6434bacd764774b84f38512bf6730d2a0f6b0f6241eabfffeb153ffffb9feffffffffaaabn;
const R = 0x73eda753299d7d483339d80809a1d80553bda402fffe5bfeffffffff00000001n;
const BLS_X = 0xd201000000010000n; // |x| (x é negativo)
const H1_EFF = 0xd201000000010001n; // h_eff da RFC 9380 Seção 8.8.1 (BLS12381G1_XMD:SHA-256_SSWU_RO_)
const HALF_P = (P - 1n) >> 1n;
const SQRT_EXP = (P + 1n) >> 2n;
const HARD_EXP = (P ** 4n - P ** 2n + 1n) / R;

// Constantes da curva isógena E' e mapa 11-isogenia (RFC 9380, Seção 8.8.1 e Apêndice E.2)
const ISO_A = 0x144698a3b8e9433d693a02c96d4982b0ea985383ee66a8d8e8981aefd881ac98936f8da0e0f97f5cf428082d584c1dn;
const ISO_B = 0x12e2908d11688030018b12e8753eee3b2016c1f0f24f4070a0b9c14fcef35ef55a23215a316ceaa5d1cc48e98e172be0n;
const SWU_Z = 11n;

const X_NUM = [
	0x11a05f2b1e833340b809101dd99815856b303e88a2d7005ff2627b56cdb4e2c85610c2d5f2e62d6eaeac1662734649b7n,
	0x17294ed3e943ab2f0588bab22147a81c7c17e75b2f6a8417f565e33c70d1e86b4838f2a6f318c356e834eef1b3cb83bbn,
	0xd54005db97678ec1d1048c5d10a9a1bce032473295983e56878e501ec68e25c958c3e3d2a09729fe0179f9dac9edcb0n,
	0x1778e7166fcc6db74e0609d307e55412d7f5e4656a8dbf25f1b33289f1b330835336e25ce3107193c5b388641d9b6861n,
	0xe99726a3199f4436642b4b3e4118e5499db995a1257fb3f086eeb65982fac18985a286f301e77c451154ce9ac8895d9n,
	0x1630c3250d7313ff01d1201bf7a74ab5db3cb17dd952799b9ed3ab9097e68f90a0870d2dcae73d19cd13c1c66f652983n,
	0xd6ed6553fe44d296a3726c38ae652bfb11586264f0f8ce19008e218f9c86b2a8da25128c1052ecaddd7f225a139ed84n,
	0x17b81e7701abdbe2e8743884d1117e53356de5ab275b4db1a682c62ef0f2753339b7c8f8c8f475af9ccb5618e3f0c88en,
	0x80d3cf1f9a78fc47b90b33563be990dc43b756ce79f5574a2c596c928c5d1de4fa295f296b74e956d71986a8497e317n,
	0x169b1f8e1bcfa7c42e0c37515d138f22dd2ecb803a0c5c99676314baf4bb1b7fa3190b2edc0327797f241067be390c9en,
	0x10321da079ce07e272d8ec09d2565b0dfa7dccdde6787f96d50af36003b14866f69b771f8c285decca67df3f1605fb7bn,
	0x6e08c248e260e70bd1e962381edee3d31d79d7e22c837bc23c0bf1bc24c6b68c24b1b80b64d391fa9c8ba2e8ba2d229n,
];
const X_DEN = [
	0x8ca8d548cff19ae18b2e62f4bd3fa6f01d5ef4ba35b48ba9c9588617fc8ac62b558d681be343df8993cf9fa40d21b1cn,
	0x12561a5deb559c4348b4711298e536367041e8ca0cf0800c0126c2588c48bf5713daa8846cb026e9e5c8276ec82b3bffn,
	0xb2962fe57a3225e8137e629bff2991f6f89416f5a718cd1fca64e00b11aceacd6a3d0967c94fedcfcc239ba5cb83e19n,
	0x3425581a58ae2fec83aafef7c40eb545b08243f16b1655154cca8abc28d6fd04976d5243eecf5c4130de8938dc62cd8n,
	0x13a8e162022914a80a6f1d5f43e7a07dffdfc759a12062bb8d6b44e833b306da9bd29ba81f35781d539d395b3532a21en,
	0xe7355f8e4e667b955390f7f0506c6e9395735e9ce9cad4d0a43bcef24b8982f7400d24bc4228f11c02df9a29f6304a5n,
	0x772caacf16936190f3e0c63e0596721570f5799af53a1894e2e073062aede9cea73b3538f0de06cec2574496ee84a3an,
	0x14a7ac2a9d64a8b230b3f5b074cf01996e7f63c21bca68a81996e1cdf9822c580fa5b9489d11e2d311f7d99bbdcc5a5en,
	0xa10ecf6ada54f825e920b3dafc7a3cce07f8d1d7161366b74100da67f39883503826692abba43704776ec3a79a1d641n,
	0x95fc13ab9e92ad4476d6e3eb3a56680f682b4ee96f7d03776df533978f31c1593174e4b4b7865002d6384d168ecdd0an,
	1n,
];
const Y_NUM = [
	0x90d97c81ba24ee0259d1f094980dcfa11ad138e48a869522b52af6c956543d3cd0c7aee9b3ba3c2be9845719707bb33n,
	0x134996a104ee5811d51036d776fb46831223e96c254f383d0f906343eb67ad34d6c56711962fa8bfe097e75a2e41c696n,
	0xcc786baa966e66f4a384c86a3b49942552e2d658a31ce2c344be4b91400da7d26d521628b00523b8dfe240c72de1f6n,
	0x1f86376e8981c217898751ad8746757d42aa7b90eeb791c09e4a3ec03251cf9de405aba9ec61deca6355c77b0e5f4cbn,
	0x8cc03fdefe0ff135caf4fe2a21529c4195536fbe3ce50b879833fd221351adc2ee7f8dc099040a841b6daecf2e8fedbn,
	0x16603fca40634b6a2211e11db8f0a6a074a7d0d4afadb7bd76505c3d3ad5544e203f6326c95a807299b23ab13633a5f0n,
	0x4ab0b9bcfac1bbcb2c977d027796b3ce75bb8ca2be184cb5231413c4d634f3747a87ac2460f415ec961f8855fe9d6f2n,
	0x987c8d5333ab86fde9926bd2ca6c674170a05bfe3bdd81ffd038da6c26c842642f64550fedfe935a15e4ca31870fb29n,
	0x9fc4018bd96684be88c9e221e4da1bb8f3abd16679dc26c1e8b6e6a1f20cabe69d65201c78607a360370e577bdba587n,
	0xe1bba7a1186bdb5223abde7ada14a23c42a0ca7915af6fe06985e7ed1e4d43b9b3f7055dd4eba6f2bafaaebca731c30n,
	0x19713e47937cd1be0dfd0b8f1d43fb93cd2fcbcb6caf493fd1183e416389e61031bf3a5cce3fbafce813711ad011c132n,
	0x18b46a908f36f6deb918c143fed2edcc523559b8aaf0c2462e6bfe7f911f643249d9cdf41b44d606ce07c8a4d0074d8en,
	0xb182cac101b9399d155096004f53f447aa7b12a3426b08ec02710e807b4633f06c851c1919211f20d4c04f00b971ef8n,
	0x245a394ad1eca9b72fc00ae7be315dc757b3b080d4c158013e6632d3c40659cc6cf90ad1c232a6442d9d3f5db980133n,
	0x5c129645e44cf1102a159f748c4a3fc5e673d81d7e86568d9ab0f5d396a7ce46ba1049b6579afb7866b1e715475224bn,
	0x15e6be4e990f03ce4ea50b3b42df2eb5cb181d8f84965a3957add4fa95af01b2b665027efec01c7704b456be69c8b604n,
];
const Y_DEN = [
	0x16112c4c3a9c98b252181140fad0eae9601a6de578980be6eec3232b5be72e7a07f3688ef60c206d01479253b03663c1n,
	0x1962d75c2381201e1a0cbd6c43c348b885c84ff731c4d59ca4a10356f453e01f78a4260763529e3532f6102c2e49a03dn,
	0x58df3306640da276faaae7d6e8eb15778c4855551ae7f310c35a5dd279cd2eca6757cd636f96f891e2538b53dbf67f2n,
	0x16b7d288798e5395f20d23bf89edb4d1d115c5dbddbcd30e123da489e726af41727364f2c28297ada8d26d98445f5416n,
	0xbe0e079545f43e4b00cc912f8228ddcc6d19c9f0f69bbb0542eda0fc9dec916a20b15dc0fd2ededda39142311a5001dn,
	0x8d9e5297186db2d9fb266eaac783182b70152c65550d881c5ecd87b6f0f5a6449f38db9dfa9cce202c6477faaf9b7acn,
	0x166007c08a99db2fc3ba8734ace9824b5eecfdfa8d0cf8ef5dd365bc400a0051d5fa9c01a58b1fb93d1a1399126a775cn,
	0x16a3ef08be3ea7ea03bcddfabba6ff6ee5a4375efa1f4fd7feb34fd206357132b920f5b00801dee460ee415a15812ed9n,
	0x1866c8ed336c61231a1be54fd1d74cc4f9fb0ce4c6af5920abc5750c4bf39b4852cfe2f7bb9248836b233d9d55535d4an,
	0x167a55cda70a6e1cea820597d94a84903216f763e13d87bb5308592e7ea7d4fbc7385ea3d529b35e346ef48bb8913f55n,
	0x4d2f259eea405bd48f010a01ad2911d9c6dd039bb61a6290e591b36e636a5c871a5c29f4f83060400f8b49cba8f6aa8n,
	0xaccbb67481d033ff5852c1e48c50c477f94ff8aefce42d28c0f9a88cea7913516f968986f7ebbea9684b529e2561092n,
	0xad6b9514c767fe3c3613144b45f1496543346d98adf02267d5ceef9a00d9b8693000763e3b90ac11e99b138573345ccn,
	0x2660400eb2e4f3b628bdd0d53cd76f2bf565b94e72927c1cb748df27942480e420517bd8714cc80d1fadc1326ed06f7n,
	0xe0fa1d816ddc03e6b24255e0d7819c171c40f65e273b853324efcd6356caa205ca2f570f13497804415473a1d634b8fn,
	1n,
];

const DST = Buffer.from('BLS_SIG_BLS12381G1_XMD:SHA-256_SSWU_RO_NUL_', 'ascii');

export const QUICKNET_PUBLIC_KEY =
	'83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a';

// ─── Fp ──────────────────────────────────────────────────────────────────────────────────

const fpMod = (a) => {
	const r = a % P;
	return r >= 0n ? r : r + P;
};
const fpAdd = (a, b) => {
	const r = a + b;
	return r >= P ? r - P : r;
};
const fpSub = (a, b) => (a >= b ? a - b : a - b + P);
const fpNeg = (a) => (a === 0n ? 0n : P - a);
const fpMul = (a, b) => (a * b) % P;
const fpSqr = (a) => (a * a) % P;
function fpPow(base, exp) {
	let r = 1n;
	let b = fpMod(base);
	let e = exp;
	while (e > 0n) {
		if (e & 1n) r = (r * b) % P;
		b = (b * b) % P;
		e >>= 1n;
	}
	return r;
}
function fpInv(a) {
	if (a === 0n) throw new Error('Inversão de zero em Fp');
	let lm = 1n;
	let hm = 0n;
	let low = fpMod(a);
	let high = P;
	while (low > 1n) {
		const q = high / low;
		const nm = hm - lm * q;
		const nw = high - low * q;
		hm = lm;
		high = low;
		lm = nm;
		low = nw;
	}
	return fpMod(lm);
}

// ─── Fp2 = Fp[u] / (u^2 + 1) ─────────────────────────────────────────────────────────────

const FP2_0 = [0n, 0n];
const FP2_1 = [1n, 0n];
const FP2_B = [4n, 4n]; // 4 * (1 + u)
const fp2Eq = (a, b) => a[0] === b[0] && a[1] === b[1];
const fp2IsZero = (a) => a[0] === 0n && a[1] === 0n;
const fp2Add = (a, b) => [fpAdd(a[0], b[0]), fpAdd(a[1], b[1])];
const fp2Sub = (a, b) => [fpSub(a[0], b[0]), fpSub(a[1], b[1])];
const fp2Neg = (a) => [fpNeg(a[0]), fpNeg(a[1])];
const fp2Conj = (a) => [a[0], fpNeg(a[1])];
const fp2Mul = (a, b) => {
	const t0 = (a[0] * b[0]) % P;
	const t1 = (a[1] * b[1]) % P;
	const t2 = ((a[0] + a[1]) * (b[0] + b[1])) % P;
	return [fpSub(t0, t1), fpSub(fpSub(t2, t0), t1)];
};
const fp2Sqr = (a) => {
	const ab = (a[0] * a[1]) % P;
	return [fpSub((a[0] * a[0]) % P, (a[1] * a[1]) % P), fpAdd(ab, ab)];
};
// Multiplicação por xi = 1 + u
const fp2MulXi = (a) => [fpSub(a[0], a[1]), fpAdd(a[0], a[1])];
const fp2Inv = (a) => {
	const t = fpInv(fpAdd(fpSqr(a[0]), fpSqr(a[1])));
	return [fpMul(a[0], t), fpMul(fpNeg(a[1]), t)];
};
function fp2Sqrt(a) {
	if (fp2IsZero(a)) return FP2_0;
	if (a[1] === 0n) {
		const y = fpPow(a[0], SQRT_EXP);
		if (fpSqr(y) === a[0]) return [y, 0n];
		const yn = fpPow(fpNeg(a[0]), SQRT_EXP);
		if (fpSqr(yn) === fpNeg(a[0])) return [0n, yn];
		return null;
	}
	const norm = fpAdd(fpSqr(a[0]), fpSqr(a[1]));
	const delta = fpPow(norm, SQRT_EXP);
	if (fpSqr(delta) !== norm) return null;
	const inv2 = (P + 1n) >> 1n;
	let x0sq = fpMul(fpAdd(a[0], delta), inv2);
	let x0 = fpPow(x0sq, SQRT_EXP);
	if (fpSqr(x0) !== x0sq) {
		x0sq = fpMul(fpSub(a[0], delta), inv2);
		x0 = fpPow(x0sq, SQRT_EXP);
		if (fpSqr(x0) !== x0sq) return null;
	}
	const x1 = fpMul(a[1], fpInv(fpAdd(x0, x0)));
	const res = [x0, x1];
	return fp2Eq(fp2Sqr(res), a) ? res : null;
}

// ─── Fp6 = Fp2[v] / (v^3 - (1 + u)) ──────────────────────────────────────────────────────

const FP6_0 = [FP2_0, FP2_0, FP2_0];
const FP6_1 = [FP2_1, FP2_0, FP2_0];
const fp6Add = (a, b) => [fp2Add(a[0], b[0]), fp2Add(a[1], b[1]), fp2Add(a[2], b[2])];
const fp6Sub = (a, b) => [fp2Sub(a[0], b[0]), fp2Sub(a[1], b[1]), fp2Sub(a[2], b[2])];
const fp6Neg = (a) => [fp2Neg(a[0]), fp2Neg(a[1]), fp2Neg(a[2])];
const fp6MulV = (a) => [fp2MulXi(a[2]), a[0], a[1]];
function fp6Mul(a, b) {
	const t0 = fp2Mul(a[0], b[0]);
	const t1 = fp2Mul(a[1], b[1]);
	const t2 = fp2Mul(a[2], b[2]);
	const c0 = fp2Add(t0, fp2MulXi(fp2Sub(fp2Sub(fp2Mul(fp2Add(a[1], a[2]), fp2Add(b[1], b[2])), t1), t2)));
	const c1 = fp2Add(fp2Sub(fp2Sub(fp2Mul(fp2Add(a[0], a[1]), fp2Add(b[0], b[1])), t0), t1), fp2MulXi(t2));
	const c2 = fp2Add(fp2Sub(fp2Sub(fp2Mul(fp2Add(a[0], a[2]), fp2Add(b[0], b[2])), t0), t2), t1);
	return [c0, c1, c2];
}
function fp6Sqr(a) {
	const s0 = fp2Sqr(a[0]);
	const ab = fp2Mul(a[0], a[1]);
	const s1 = fp2Add(ab, ab);
	const s2 = fp2Sqr(fp2Add(fp2Sub(a[0], a[1]), a[2]));
	const bc = fp2Mul(a[1], a[2]);
	const s3 = fp2Add(bc, bc);
	const s4 = fp2Sqr(a[2]);
	const c0 = fp2Add(s0, fp2MulXi(s3));
	const c1 = fp2Add(s1, fp2MulXi(s4));
	const c2 = fp2Sub(fp2Add(fp2Add(s1, s2), s3), fp2Add(s0, s4));
	return [c0, c1, c2];
}
function fp6Inv(a) {
	const t0 = fp2Sub(fp2Sqr(a[0]), fp2MulXi(fp2Mul(a[1], a[2])));
	const t1 = fp2Sub(fp2MulXi(fp2Sqr(a[2])), fp2Mul(a[0], a[1]));
	const t2 = fp2Sub(fp2Sqr(a[1]), fp2Mul(a[0], a[2]));
	const factor = fp2Inv(fp2Add(fp2Mul(a[0], t0), fp2MulXi(fp2Add(fp2Mul(a[2], t1), fp2Mul(a[1], t2)))));
	return [fp2Mul(t0, factor), fp2Mul(t1, factor), fp2Mul(t2, factor)];
}

// ─── Fp12 = Fp6[w] / (w^2 - v) ───────────────────────────────────────────────────────────

const FP12_1 = [FP6_1, FP6_0];
const fp12Eq = (a, b) =>
	fp2Eq(a[0][0], b[0][0]) &&
	fp2Eq(a[0][1], b[0][1]) &&
	fp2Eq(a[0][2], b[0][2]) &&
	fp2Eq(a[1][0], b[1][0]) &&
	fp2Eq(a[1][1], b[1][1]) &&
	fp2Eq(a[1][2], b[1][2]);
const fp12Conj = (a) => [a[0], fp6Neg(a[1])];
function fp12Mul(a, b) {
	const aa = fp6Mul(a[0], b[0]);
	const bb = fp6Mul(a[1], b[1]);
	const c0 = fp6Add(aa, fp6MulV(bb));
	const c1 = fp6Sub(fp6Sub(fp6Mul(fp6Add(a[0], a[1]), fp6Add(b[0], b[1])), aa), bb);
	return [c0, c1];
}
function fp12Sqr(a) {
	const ab = fp6Mul(a[0], a[1]);
	const c0 = fp6Sub(fp6Mul(fp6Add(a[0], a[1]), fp6Add(a[0], fp6MulV(a[1]))), fp6Add(ab, fp6MulV(ab)));
	const c1 = fp6Add(ab, ab);
	return [c0, c1];
}
function fp12Inv(a) {
	const t = fp6Inv(fp6Sub(fp6Sqr(a[0]), fp6MulV(fp6Sqr(a[1]))));
	return [fp6Mul(a[0], t), fp6Neg(fp6Mul(a[1], t))];
}
function fp12Pow(base, exp) {
	let r = FP12_1;
	let b = base;
	let e = exp;
	while (e > 0n) {
		if (e & 1n) r = fp12Mul(r, b);
		b = fp12Sqr(b);
		e >>= 1n;
	}
	return r;
}

// Constantes de Frobenius p^2 em Fp12: xi^((p^2 - 1)/6), xi^((p^2 - 1)/3), etc.
function fp2Pow(base, exp) {
	let r = FP2_1;
	let b = base;
	let e = exp;
	while (e > 0n) {
		if (e & 1n) r = fp2Mul(r, b);
		b = fp2Sqr(b);
		e >>= 1n;
	}
	return r;
}
const XI = [1n, 1n];
const FROB2_C1 = fp2Pow(XI, (P * P - 1n) / 3n);
const FROB2_C2 = fp2Pow(XI, (2n * (P * P - 1n)) / 3n);
const FROB2_W = fp2Pow(XI, (P * P - 1n) / 6n);
const FROB2_W1 = fp2Mul(FROB2_W, FROB2_C1);
const FROB2_W2 = fp2Mul(FROB2_W, FROB2_C2);

function fp12Frob2(a) {
	return [
		[a[0][0], fp2Mul(a[0][1], FROB2_C1), fp2Mul(a[0][2], FROB2_C2)],
		[fp2Mul(a[1][0], FROB2_W), fp2Mul(a[1][1], FROB2_W1), fp2Mul(a[1][2], FROB2_W2)],
	];
}

// ─── Curvas G1 e G2 ──────────────────────────────────────────────────────────────────────

function g1Add(p1, p2) {
	if (!p1) return p2;
	if (!p2) return p1;
	const [x1, y1] = p1;
	const [x2, y2] = p2;
	if (x1 === x2) {
		if (y1 !== y2 || y1 === 0n) return null;
		const lam = fpMul(fpMul(3n, fpSqr(x1)), fpInv(fpAdd(y1, y1)));
		const x3 = fpSub(fpSqr(lam), fpAdd(x1, x1));
		return [x3, fpSub(fpMul(lam, fpSub(x1, x3)), y1)];
	}
	const lam = fpMul(fpSub(y2, y1), fpInv(fpSub(x2, x1)));
	const x3 = fpSub(fpSub(fpSqr(lam), x1), x2);
	return [x3, fpSub(fpMul(lam, fpSub(x1, x3)), y1)];
}
function g1Mul(pt, k) {
	let r = null;
	let a = pt;
	let e = k;
	while (e > 0n) {
		if (e & 1n) r = g1Add(r, a);
		a = g1Add(a, a);
		e >>= 1n;
	}
	return r;
}
const g1Neg = (pt) => (pt ? [pt[0], fpNeg(pt[1])] : null);

function g2Add(p1, p2) {
	if (!p1) return p2;
	if (!p2) return p1;
	const [x1, y1] = p1;
	const [x2, y2] = p2;
	if (fp2Eq(x1, x2)) {
		if (!fp2Eq(y1, y2) || fp2IsZero(y1)) return null;
		const x1sq = fp2Sqr(x1);
		const lam = fp2Mul(fp2Add(fp2Add(x1sq, x1sq), x1sq), fp2Inv(fp2Add(y1, y1)));
		const x3 = fp2Sub(fp2Sqr(lam), fp2Add(x1, x1));
		return [x3, fp2Sub(fp2Mul(lam, fp2Sub(x1, x3)), y1)];
	}
	const lam = fp2Mul(fp2Sub(y2, y1), fp2Inv(fp2Sub(x2, x1)));
	const x3 = fp2Sub(fp2Sub(fp2Sqr(lam), x1), x2);
	return [x3, fp2Sub(fp2Mul(lam, fp2Sub(x1, x3)), y1)];
}
function g2Mul(pt, k) {
	let r = null;
	let a = pt;
	let e = k;
	while (e > 0n) {
		if (e & 1n) r = g2Add(r, a);
		a = g2Add(a, a);
		e >>= 1n;
	}
	return r;
}

const G2_GEN = [
	[
		0x024aa2b2f08f0a91260805272dc51051c6e47ad4fa403b02b4510b647ae3d1770bac0326a805bbefd48056c8c121bdb8n,
		0x13e02b6052719f607dacd3a088274f65596bd0d09920b61ab5da61bbdc7f5049334cf11213945d57e5ac7d055d042b7en,
	],
	[
		0x0ce5d527727d6e118cc9cdc6da2e351aadfd9baa8cbdd3a76d429a695160d12c923ac9cc3baca289e193548608b82801n,
		0x0606c4a02ea734cc32acd2b02bc28b99cb3e287e85a763af267492ab572e99ab3f370d275cec1da1aaa9075ff05f79ben,
	],
];

// ─── Decodificação comprimida (Zcash / IETF) ─────────────────────────────────────────────

function bytesToBigInt(buf) {
	let n = 0n;
	for (const b of buf) n = (n << 8n) | BigInt(b);
	return n;
}

function decodificarG1(hex) {
	if (typeof hex !== 'string' || !/^[0-9a-fA-F]{96}$/.test(hex)) return null;
	const b = Buffer.from(hex, 'hex');
	const flags = b[0] & 0xe0;
	if ((flags & 0x80) === 0) return null; // não comprimido
	if ((flags & 0x40) !== 0) return null; // ponto no infinito (rejeita assinatura nula)
	const maior = (flags & 0x20) !== 0;
	b[0] &= 0x1f;
	const x = bytesToBigInt(b);
	if (x >= P) return null;
	const y2 = fpAdd(fpMul(fpSqr(x), x), 4n);
	let y = fpPow(y2, SQRT_EXP);
	if (fpSqr(y) !== y2) return null;
	if ((y > HALF_P) !== maior) y = fpNeg(y);
	const pt = [x, y];
	if (g1Mul(pt, R) !== null) return null; // fora do subgrupo de ordem prima r
	return pt;
}

function decodificarG2(hex) {
	if (typeof hex !== 'string' || !/^[0-9a-fA-F]{192}$/.test(hex)) return null;
	const b = Buffer.from(hex, 'hex');
	const flags = b[0] & 0xe0;
	if ((flags & 0x80) === 0) return null;
	if ((flags & 0x40) !== 0) return null;
	const maior = (flags & 0x20) !== 0;
	b[0] &= 0x1f;
	const x1 = bytesToBigInt(b.subarray(0, 48));
	const x0 = bytesToBigInt(b.subarray(48, 96));
	if (x0 >= P || x1 >= P) return null;
	const x = [x0, x1];
	const y2 = fp2Add(fp2Mul(fp2Sqr(x), x), FP2_B);
	let y = fp2Sqrt(y2);
	if (!y) return null;
	const yMaior = y[1] !== 0n ? y[1] > HALF_P : y[0] > HALF_P;
	if (yMaior !== maior) y = fp2Neg(y);
	const pt = [x, y];
	if (g2Mul(pt, R) !== null) return null;
	return pt;
}

// ─── Hash-to-G1 (RFC 9380: BLS_SIG_BLS12381G1_XMD:SHA-256_SSWU_RO_NUL_) ───────────────────

const sha256Buf = (data) => createHash('sha256').update(data).digest();

function expandMessageXmd(msg, dst, lenInBytes) {
	const dstPrime = Buffer.concat([dst, Buffer.from([dst.length])]);
	const zPad = Buffer.alloc(64);
	const lStr = Buffer.from([(lenInBytes >> 8) & 0xff, lenInBytes & 0xff]);
	const b0 = sha256Buf(Buffer.concat([zPad, msg, lStr, Buffer.from([0]), dstPrime]));
	const out = [];
	let prev = sha256Buf(Buffer.concat([b0, Buffer.from([1]), dstPrime]));
	out.push(prev);
	const ell = Math.ceil(lenInBytes / 32);
	for (let i = 2; i <= ell; i++) {
		const xored = Buffer.alloc(32);
		for (let j = 0; j < 32; j++) xored[j] = b0[j] ^ prev[j];
		prev = sha256Buf(Buffer.concat([xored, Buffer.from([i]), dstPrime]));
		out.push(prev);
	}
	return Buffer.concat(out).subarray(0, lenInBytes);
}

function polyEval(coeffs, x) {
	let acc = 0n;
	for (let i = coeffs.length - 1; i >= 0; i--) {
		acc = fpAdd(fpMul(acc, x), coeffs[i]);
	}
	return acc;
}

function mapToCurveSwuG1(u) {
	// Simplified SWU sobre E': y^2 = x^3 + ISO_A * x + ISO_B, Z = 11
	const u2 = fpSqr(u);
	const zu2 = fpMul(SWU_Z, u2);
	const tv1 = fpAdd(fpSqr(zu2), zu2);
	let x1;
	if (tv1 === 0n) {
		x1 = fpMul(ISO_B, fpInv(fpMul(SWU_Z, ISO_A)));
	} else {
		x1 = fpMul(fpMul(fpNeg(ISO_B), fpInv(ISO_A)), fpAdd(1n, fpInv(tv1)));
	}
	const gx1 = fpAdd(fpAdd(fpMul(fpSqr(x1), x1), fpMul(ISO_A, x1)), ISO_B);
	let y1 = fpPow(gx1, SQRT_EXP);
	let x;
	let y;
	if (fpSqr(y1) === gx1) {
		x = x1;
		y = y1;
	} else {
		const x2 = fpMul(zu2, x1);
		const gx2 = fpAdd(fpAdd(fpMul(fpSqr(x2), x2), fpMul(ISO_A, x2)), ISO_B);
		const y2 = fpPow(gx2, SQRT_EXP);
		if (fpSqr(y2) !== gx2) throw new Error('Falha no mapeamento SWU');
		x = x2;
		y = y2;
	}
	if ((u & 1n) !== (y & 1n)) y = fpNeg(y);
	// 11-isogenia E' -> E
	const xDen = polyEval(X_DEN, x);
	const yDen = polyEval(Y_DEN, x);
	if (xDen === 0n || yDen === 0n) return null;
	const xOut = fpMul(polyEval(X_NUM, x), fpInv(xDen));
	const yOut = fpMul(y, fpMul(polyEval(Y_NUM, x), fpInv(yDen)));
	return [xOut, yOut];
}

function hashToG1(msg) {
	const uniform = expandMessageXmd(msg, DST, 128);
	const u0 = bytesToBigInt(uniform.subarray(0, 64)) % P;
	const u1 = bytesToBigInt(uniform.subarray(64, 128)) % P;
	const q0 = mapToCurveSwuG1(u0);
	const q1 = mapToCurveSwuG1(u1);
	const sum = g1Add(q0, q1);
	return g1Mul(sum, H1_EFF);
}

// ─── Emparelhamento Ate ótimo e(P, Q) ────────────────────────────────────────────────────

function linhaPonto(lam, xT, yT, p) {
	// Avaliação da reta no twist M-type (X = x/w^2, Y = y/w^3, w^2 = v):
	// (lam * xT - yT) + (-lam * xP) * v + (yP) * v * w
	const intercept = fp2Sub(fp2Mul(lam, xT), yT);
	const negLamX = [fpMul(fpNeg(lam[0]), p[0]), fpMul(fpNeg(lam[1]), p[0])];
	const c0 = [intercept, negLamX, FP2_0];
	const c1 = [FP2_0, [p[1], 0n], FP2_0];
	return [c0, c1];
}

function millerDouble(T, P1) {
	const [xT, yT] = T;
	const xT2 = fp2Sqr(xT);
	const lam = fp2Mul(fp2Add(fp2Add(xT2, xT2), xT2), fp2Inv(fp2Add(yT, yT)));
	const x3 = fp2Sub(fp2Sqr(lam), fp2Add(xT, xT));
	const y3 = fp2Sub(fp2Mul(lam, fp2Sub(xT, x3)), yT);
	return [[x3, y3], linhaPonto(lam, xT, yT, P1)];
}

function millerAdd(T, Q, P1) {
	const [xT, yT] = T;
	const [xQ, yQ] = Q;
	const lam = fp2Mul(fp2Sub(yQ, yT), fp2Inv(fp2Sub(xQ, xT)));
	const x3 = fp2Sub(fp2Sub(fp2Sqr(lam), xT), xQ);
	const y3 = fp2Sub(fp2Mul(lam, fp2Sub(xT, x3)), yT);
	return [[x3, y3], linhaPonto(lam, xT, yT, P1)];
}

function millerLoop(P1, Q2) {
	let T = Q2;
	let f = FP12_1;
	for (let i = 62; i >= 0; i--) {
		f = fp12Sqr(f);
		let line;
		[T, line] = millerDouble(T, P1);
		f = fp12Mul(f, line);
		if ((BLS_X >> BigInt(i)) & 1n) {
			[T, line] = millerAdd(T, Q2, P1);
			f = fp12Mul(f, line);
		}
	}
	return fp12Conj(f);
}

function finalExp(f) {
	// Parte fácil: f^((p^6 - 1)(p^2 + 1))
	const f1 = fp12Mul(fp12Conj(f), fp12Inv(f));
	const f2 = fp12Mul(fp12Frob2(f1), f1);
	// Parte difícil: f2^((p^4 - p^2 + 1) / r)
	return fp12Pow(f2, HARD_EXP);
}

const pkCache = new Map();
function chavePublicaG2(hex) {
	const k = hex.toLowerCase();
	if (!pkCache.has(k)) pkCache.set(k, decodificarG2(k));
	return pkCache.get(k);
}

/**
 * Verifica a assinatura BLS de uma rodada da rede quicknet do drand.
 * Falha fechado (retorna false) para qualquer entrada inválida, fora da curva, fora do subgrupo ou assinatura forjada.
 */
export function verificarAssinaturaQuicknet(rodada, assinaturaHex, chavePublicaHex = QUICKNET_PUBLIC_KEY) {
	if (!Number.isSafeInteger(rodada) || rodada < 1) return false;
	const sig = decodificarG1(assinaturaHex);
	if (!sig) return false;
	const pk = chavePublicaG2(chavePublicaHex);
	if (!pk) return false;
	const roundBuf = Buffer.alloc(8);
	roundBuf.writeBigUInt64BE(BigInt(rodada));
	const msg = sha256Buf(roundBuf);
	const hm = hashToG1(msg);
	if (!hm) return false;
	const f = fp12Mul(millerLoop(sig, G2_GEN), millerLoop(g1Neg(hm), pk));
	return fp12Eq(finalExp(f), FP12_1);
}
