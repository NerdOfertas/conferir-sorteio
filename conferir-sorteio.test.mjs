// node --test
// Roda o conferidor sem rede externa contra o sorteio do PS5, uma lista pequena cuja ordem foi calculada pelas
// funções do próprio Bot, e servidores HTTP locais para testar modo URL, quórum e assinatura BLS do drand.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { verificarAssinaturaQuicknet } from './bls-quicknet.mjs';
import { conferir, DRAND, lerArgumentos } from './conferir-sorteio.mjs';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const script = join(aqui, 'conferir-sorteio.mjs');
const temp = mkdtempSync(join(tmpdir(), 'conferir-sorteio-'));

/** O sorteio do PS5 (nerdofertas.com/sorteio/1, apurado em 10/11/2026). */
const PS5 = {
	lista: join(aqui, 'exemplos', 'sorteio-1', 'lista.txt'),
	rodada: '33849612',
	carimbo: '709e0aabd2578a68b226f280c68dc9a24367207cb00bf5a813e4c373efcb5a0f',
	semente: '8b4f248713a0000ec172ac990d4c2e0b8d1f3e00feb0d332aed73a912a4fa70d',
	assinatura: '8f3ece20dce2d26d36215ad08d1bcc84c2bb0e3e2f055a626ca7f6e74d0d55fa607cd53c66c7b5791cea6c0f3e929b37',
	resultado: '2088',
	encerramento: '2026-11-10T20:00:00-03:00',
};
const doPs5 = (lista = PS5.lista) => [lista, '--rodada', PS5.rodada, '--carimbo', PS5.carimbo, '--semente', PS5.semente, '--resultado', PS5.resultado];

function rodar(...args) {
	const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
	return { codigo: r.status, saida: r.stdout + r.stderr };
}

function arquivo(nome, texto) {
	const caminho = join(temp, nome);
	writeFileSync(caminho, texto);
	return caminho;
}

async function comServidor(handler, fn) {
	const srv = createServer(handler);
	await new Promise((r) => srv.listen(0, '127.0.0.1', r));
	const { port } = srv.address();
	const base = `http://127.0.0.1:${port}`;
	try {
		return await fn(base);
	} finally {
		await new Promise((r) => srv.close(r));
	}
}

test('o sorteio do PS5 confere e avisa quando não há âncora externa', () => {
	const r = rodar(...doPs5());
	assert.equal(r.codigo, 0, r.saida);
	assert.match(r.saida, /4\.026 pessoas, 4\.307 bilhetes/);
	assert.match(r.saida, /OK: a lista é a que foi carimbada\./);
	assert.match(r.saida, /AVISO: sem âncora externa anterior à rodada/);
	assert.match(r.saida, / 1º {2}nº 2088 /);
	assert.match(r.saida, /OK: igual ao resultado publicado \(2088\)\./);
	assert.match(r.saida, /Resultado: confere\./);
});

test('uma linha mexida na lista é acusada', () => {
	const mexida = readFileSync(PS5.lista, 'utf8').replace(/^1:([^:]+):1$/m, '1:$1:2');
	const r = rodar(...doPs5(arquivo('mexida.txt', mexida)));
	assert.equal(r.codigo, 1, r.saida);
	assert.match(r.saida, /NÃO CONFERE: a lista não é a que foi carimbada\./);
});

test('resultado publicado diferente da conta é acusado', () => {
	const r = rodar(PS5.lista, '--rodada', PS5.rodada, '--carimbo', PS5.carimbo, '--semente', PS5.semente, '--resultado', '2089');
	assert.equal(r.codigo, 1, r.saida);
	assert.match(r.saida, /NÃO CONFERE: o resultado publicado é 2089 e a conta dá 2088\./);
});

test('quebra de linha no fim, CRLF e BOM não mudam o carimbo (mesmo se o checkout já vier em CRLF)', () => {
	const bruto = readFileSync(PS5.lista, 'utf8').replace(/\r\n/g, '\n');
	const salva = `\uFEFF${bruto.replace(/\n/g, '\r\n')}\r\n`;
	const r = rodar(...doPs5(arquivo('salva-no-editor.txt', salva)));
	assert.equal(r.codigo, 0, r.saida);
});

test('--numero diz as chances e a posição em que o número saiu', () => {
	const r = rodar(...doPs5(), '--numero', '17');
	assert.equal(r.codigo, 0, r.saida);
	assert.match(r.saida, /O nº 17 está na lista, com 1 chance/);
	assert.match(r.saida, /Saiu na 1\.186ª posição de 4\.026\./);
	assert.match(rodar(...doPs5(), '--numero', '999999').saida, /O nº 999999 não está na lista/);
});

test('lista com chances extras: a ordem inteira é a das funções do Bot', () => {
	// 10 pessoas, 21 bilhetes. A ordem esperada saiu das funções de sorteio do próprio Bot.
	const lista = arquivo('pequena.txt', ['3:aaa:2', '7:bbb:1', '8:ccc:5', '12:ddd:1', '13:eee:3', '20:fff:1', '21:ggg:1', '34:hhh:4', '55:iii:1', '89:jjj:2'].join('\n'));
	const r = rodar(
		lista,
		'--rodada', '1',
		'--semente', 'b5feb1a7f3807fc258ae46f1c0ab8f93cfd904d0fae999d097016e3f1a8e0766',
		'--carimbo', '5b343d52c740657a8e12aafc8c7d1f903658d15d92d268b71d86052d616812c2',
		'--resultado', '7,55,3,12,13,34,8,89,20,21',
	);
	assert.equal(r.codigo, 0, r.saida);
	assert.match(r.saida, /10 pessoas, 21 bilhetes/);
});

test('lista fora do formato ou fora de ordem é acusada', () => {
	const semente = ['--rodada', '1', '--semente', PS5.semente];
	assert.match(rodar(arquivo('torta.txt', '1:aaa:1\ndois:bbb:1'), ...semente).saida, /NÃO CONFERE: a linha 2 está fora do formato/);
	assert.match(rodar(arquivo('desordem.txt', '2:aaa:1\n1:bbb:1'), ...semente).saida, /NÃO CONFERE: a linha 2 está fora da ordem de número/);
	assert.match(rodar(arquivo('repetida.txt', '1:aaa:1\n2:aaa:1'), ...semente).saida, /NÃO CONFERE: o comprovante da linha 2 aparece duas vezes/);
});

test('sem a rodada ou com opção errada, sai 2 e diz o que falta', () => {
	const semRodada = rodar(PS5.lista);
	assert.equal(semRodada.codigo, 2);
	assert.match(semRodada.saida, /Falta a rodada do drand/);
	assert.equal(rodar(PS5.lista, '--carimbo', 'abc').codigo, 2);
	assert.equal(rodar(PS5.lista, '--nada', '1').codigo, 2);
	assert.equal(rodar('https://nerdofertas.com/outra-coisa').codigo, 2);
	assert.equal(rodar(PS5.lista, '--encerramento', '2026-11-10 20:00').codigo, 2);
});

// ─── G12-05: falha fechada quando falta carimbo ou resultado ──────────────────────────────

test('modo arquivo sem --carimbo ou sem --resultado falha fechado e não imprime confere', () => {
	const semAmbos = rodar(PS5.lista, '--rodada', PS5.rodada, '--semente', PS5.semente);
	assert.equal(semAmbos.codigo, 1, semAmbos.saida);
	assert.doesNotMatch(semAmbos.saida, /Resultado: confere\./);
	assert.match(semAmbos.saida, /NÃO CONFERE: falta o carimbo publicado/);
	assert.match(semAmbos.saida, /NÃO CONFERE: falta o resultado publicado/);
	assert.match(semAmbos.saida, /Resultado: NÃO CONFERE\./);

	const semCarimbo = rodar(PS5.lista, '--rodada', PS5.rodada, '--semente', PS5.semente, '--resultado', PS5.resultado);
	assert.equal(semCarimbo.codigo, 1, semCarimbo.saida);
	assert.doesNotMatch(semCarimbo.saida, /Resultado: confere\./);
	assert.match(semCarimbo.saida, /NÃO CONFERE: falta o carimbo publicado/);

	const semResultado = rodar(PS5.lista, '--rodada', PS5.rodada, '--semente', PS5.semente, '--carimbo', PS5.carimbo);
	assert.equal(semResultado.codigo, 1, semResultado.saida);
	assert.doesNotMatch(semResultado.saida, /Resultado: confere\./);
	assert.match(semResultado.saida, /NÃO CONFERE: falta o resultado publicado/);
});

test('modo URL sem carimbo ou sem resultado na página falha fechado', async () => {
	const listaBytes = readFileSync(PS5.lista);
	const htmlSemCarimbo = `<a href="https://api.drand.sh/${DRAND.cadeia}/public/${PS5.rodada}">drand</a><table><tr><td class="n">${PS5.resultado}</td></tr></table>`;
	const htmlSemResultado = `<span class="carimbo">${PS5.carimbo}</span><a href="https://api.drand.sh/${DRAND.cadeia}/public/${PS5.rodada}">drand</a>`;

	await comServidor((req, res) => {
		if (req.url === '/sorteio/1/lista') return res.end(listaBytes);
		if (req.url === '/sorteio/1') return res.end(htmlSemCarimbo);
		if (req.url === '/sorteio/2/lista') return res.end(listaBytes);
		if (req.url === '/sorteio/2') return res.end(htmlSemResultado);
		res.statusCode = 404;
		res.end('not found');
	}, async (base) => {
		const r1 = await conferir(lerArgumentos([`${base}/sorteio/1`, '--semente', PS5.semente]));
		assert.equal(r1.confere, false);
		assert.match(r1.linhas.join('\n'), /a página não trouxe o carimbo publicado/);
		assert.doesNotMatch(r1.linhas.join('\n'), /Resultado: confere\./);

		const r2 = await conferir(lerArgumentos([`${base}/sorteio/2`, '--semente', PS5.semente]));
		assert.equal(r2.confere, false);
		assert.match(r2.linhas.join('\n'), /a página não trouxe o resultado publicado/);
		assert.doesNotMatch(r2.linhas.join('\n'), /Resultado: confere\./);
	});
});

// ─── G12-06: anterioridade (âncora externa) e conferência da rodada contra encerramento ──

test('--encerramento confere a rodada contra a regra do regulamento', () => {
	const ok = rodar(...doPs5(), '--encerramento', PS5.encerramento);
	assert.equal(ok.codigo, 0, ok.saida);
	assert.match(ok.saida, /OK: rodada 33849612 bate com o encerramento/);

	const errado = rodar(...doPs5(), '--encerramento', '2026-11-10T20:05:00-03:00');
	assert.equal(errado.codigo, 1, errado.saida);
	assert.match(errado.saida, /NÃO CONFERE: pelo encerramento/);
	assert.doesNotMatch(errado.saida, /Resultado: confere\./);
});

test('--ancora valida carimbo e anterioridade antes da rodada e recusa âncora tardia ou da mesma origem', async () => {
	const ancoraBoa = arquivo('ancora-boa.json', JSON.stringify({ carimbo: PS5.carimbo, registradoEm: '2026-11-10T20:05:00-03:00' }));
	const ok = rodar(...doPs5(), '--ancora', ancoraBoa);
	assert.equal(ok.codigo, 0, ok.saida);
	assert.match(ok.saida, /OK: âncora externa confirma o carimbo antes da rodada/);
	assert.doesNotMatch(ok.saida, /AVISO: sem âncora externa/);

	const ancoraTardia = arquivo('ancora-tardia.json', JSON.stringify({ carimbo: PS5.carimbo, registradoEm: '2026-11-10T20:10:00-03:00' }));
	const tarde = rodar(...doPs5(), '--ancora', ancoraTardia);
	assert.equal(tarde.codigo, 1, tarde.saida);
	assert.match(tarde.saida, /NÃO CONFERE: a âncora foi registrada em .*, não antes da rodada/);

	const ancoraOutroHash = arquivo('ancora-outro.json', JSON.stringify({ carimbo: '0'.repeat(64), registradoEm: '2026-11-10T20:05:00-03:00' }));
	const outro = rodar(...doPs5(), '--ancora', ancoraOutroHash);
	assert.equal(outro.codigo, 1, outro.saida);
	assert.match(outro.saida, /NÃO CONFERE: o carimbo da âncora .* não bate/);

	// Modo URL: âncora na mesma origem da página não prova anterioridade independente
	const listaBytes = readFileSync(PS5.lista);
	const htmlCompleto = `<span class="carimbo">${PS5.carimbo}</span><a href="https://api.drand.sh/${DRAND.cadeia}/public/${PS5.rodada}">drand</a><table><tr><td class="n">${PS5.resultado}</td></tr></table>`;
	await comServidor((req, res) => {
		if (req.url === '/sorteio/1/lista') return res.end(listaBytes);
		if (req.url === '/sorteio/1') return res.end(htmlCompleto);
		if (req.url === '/ancora.json') return res.end(JSON.stringify({ carimbo: PS5.carimbo, registradoEm: '2026-11-10T20:05:00-03:00' }));
		res.statusCode = 404;
		res.end();
	}, async (base) => {
		const r = await conferir(lerArgumentos([`${base}/sorteio/1`, '--semente', PS5.semente, '--ancora', `${base}/ancora.json`]));
		assert.equal(r.confere, false);
		assert.match(r.linhas.join('\n'), /a âncora está na mesma origem da página do sorteio/);
	});
});

// ─── G12-07: verificação BLS quicknet e quórum de espelhos drand ─────────────────────────

test('verificarAssinaturaQuicknet aceita assinaturas reais e rejeita forjadas', () => {
	assert.equal(verificarAssinaturaQuicknet(Number(PS5.rodada), PS5.assinatura), true);
	assert.equal(verificarAssinaturaQuicknet(1, 'b55e7cb2d5c613ee0b2e28d6750aabbb78c39dcc96bd9d38c2c2e12198df95571de8e8e402a0cc48871c7089a2b3af4b'), true);
	// Assinatura de outra rodada
	assert.equal(verificarAssinaturaQuicknet(2, 'b55e7cb2d5c613ee0b2e28d6750aabbb78c39dcc96bd9d38c2c2e12198df95571de8e8e402a0cc48871c7089a2b3af4b'), false);
	// Byte adulterado
	assert.equal(verificarAssinaturaQuicknet(Number(PS5.rodada), `${PS5.assinatura.slice(0, -1)}6`), false);
	// Ponto no infinito (identidade)
	assert.equal(verificarAssinaturaQuicknet(1, `c0${'00'.repeat(47)}`), false);
});

test('drand exige quórum (>= 2 de 3 espelhos) e rejeita assinatura forjada que passaria no SHA-256', async () => {
	const beaconReal = JSON.stringify({ round: Number(PS5.rodada), randomness: PS5.semente, signature: PS5.assinatura });
	// Assinatura forjada cujo SHA-256 bate com randomness (antes passava sem BLS)
	const sigForjada = 'aa'.repeat(48);
	const randForjada = createHash('sha256').update(Buffer.from(sigForjada, 'hex')).digest('hex');
	const beaconForjado = JSON.stringify({ round: Number(PS5.rodada), randomness: randForjada, signature: sigForjada });

	const args = lerArgumentos([PS5.lista, '--rodada', PS5.rodada, '--carimbo', PS5.carimbo, '--resultado', PS5.resultado]);

	await comServidor((req, res) => {
		if (req.url.startsWith('/ok/')) return res.end(beaconReal);
		if (req.url.startsWith('/forjado/')) return res.end(beaconForjado);
		res.statusCode = 503;
		res.end('down');
	}, async (base) => {
		// 2 de 3 válidos -> passa com verificação BLS
		const rQuorumOk = await conferir(args, { espelhos: [`${base}/ok`, `${base}/ok`, `${base}/down`] });
		assert.equal(rQuorumOk.confere, true, rQuorumOk.linhas.join('\n'));
		assert.match(rQuorumOk.linhas.join('\n'), /2 de 3 espelhos concordaram e a assinatura BLS foi verificada/);

		// Apenas 1 de 3 válido -> falha fechado por quórum insuficiente
		const rSemQuorum = await conferir(args, { espelhos: [`${base}/ok`, `${base}/down`, `${base}/down`] });
		assert.equal(rSemQuorum.confere, false);
		assert.match(rSemQuorum.linhas.join('\n'), /quórum insuficiente do drand: apenas 1 de 3/);
		assert.doesNotMatch(rSemQuorum.linhas.join('\n'), /Resultado: confere\./);

		// 3 de 3 com assinatura forjada (mesmo com SHA-256 consistente) -> falha fechado na BLS
		const rForjado = await conferir(args, { espelhos: [`${base}/forjado`, `${base}/forjado`, `${base}/forjado`] });
		assert.equal(rForjado.confere, false);
		assert.match(rForjado.linhas.join('\n'), /assinatura BLS inválida para a chave pública da quicknet/);
		assert.doesNotMatch(rForjado.linhas.join('\n'), /Resultado: confere\./);
	});
});
