// Extrator de matérias do edital. Os trechos são inventados e imitam o formato de cada banca.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const source=fs.readFileSync(path.resolve(import.meta.dirname,'..','public','edital-parser.js'),'utf8');
const context=vm.createContext({window:{}});
vm.runInContext(source,context,{filename:'edital-parser.js'});
const parser=context.window.studyosEditalParser;
const plain=value=>JSON.parse(JSON.stringify(value));
const analyze=text=>plain(parser.analyze(text));
const roleNamed=(result,name)=>result.roles.find(role=>role.name.includes(name)).id;
const subjectsOf=(result,roleId,detailed=false)=>plain(parser.forRole(result,roleId,detailed)).flatMap(category=>category.subjects);
const names=(result,roleId)=>subjectsOf(result,roleId).map(subject=>subject.name);

test('Cebraspe: numeração, cargos e matéria que exclui um cargo',()=>{
  const result=analyze(`14 DOS OBJETOS DE AVALIAÇÃO
CONHECIMENTOS BÁSICOS PARA TODOS OS CARGOS
LÍNGUA PORTUGUESA: 1 Compreensão de textos. 2 Ortografia. 2.1 Emprego do hífen.
2.2 Acentuação. 3 Pontuação.
PREVIDÊNCIA COMPLEMENTAR (EXCETO PARA O CARGO DE ADVOGADO): 1 Regimes de previdência. 2 Lei
nº 12.618/2012 e suas alterações.
CONHECIMENTOS ESPECÍFICOS
CARGO 1: ADVOGADO
DIREITO CIVIL: 1 Pessoas naturais. 2 Contratos. 2.1 Disposições gerais.
CARGO 2: ANALISTA - ÁREA: APOIO ESPECIALIZADO -
ESPECIALIDADE: CONTABILIDADE
CONTABILIDADE GERAL: 1 Balanço patrimonial. 2 Custos.
ANEXO I
REQUERIMENTO: 1 Nome. 2 Endereço.`);
  assert.equal(result.found,true);
  assert.deepEqual(result.roles.map(role=>[role.number,role.name]),[['1','Advogado'],['2','Analista - Área: Apoio Especializado - Especialidade: Contabilidade']]);
  const lawyer=roleNamed(result,'Advogado'),accountant=roleNamed(result,'Contabilidade');
  assert.deepEqual(names(result,lawyer),['Língua Portuguesa','Direito Civil']);
  assert.deepEqual(names(result,accountant),['Língua Portuguesa','Previdência Complementar','Contabilidade Geral']);
  assert.deepEqual(subjectsOf(result,lawyer)[0].topics,['Compreensão de textos','Ortografia','Pontuação']);
  assert.deepEqual(subjectsOf(result,lawyer,true)[0].topics,['Compreensão de textos','Ortografia','Ortografia: Emprego do hífen','Ortografia: Acentuação','Pontuação']);
  assert.deepEqual(subjectsOf(result,accountant)[1].topics,['Regimes de previdência','Lei nº 12.618/2012 e suas alterações']);
});

test('FGV: matérias numeradas e cargo no título da categoria',()=>{
  const result=analyze(`ANEXO I – CONTEÚDO PROGRAMÁTICO
• CONHECIMENTOS BÁSICOS (COMUM A TODAS AS ESPECIALIDADES)
1 - LÍNGUA PORTUGUESA
Interpretação de texto. Tipos textuais: informativo, normativo e didático. Crase.
2 - RACIOCÍNIO LÓGICO
Proposições. Conectivos.
• CONHECIMENTOS ESPECÍFICOS: ANALISTA – Gestão (Perfil 5)
1 - ADMINISTRAÇÃO PÚBLICA
Planejamento. Lei nº 14.133/2021. Art. 37 da Constituição.
2 – Projetos e GOVERNANÇA DE TI
Escritório de projetos.`);
  assert.equal(result.roles.length,1);
  assert.deepEqual(names(result,result.roles[0].id),['Língua Portuguesa','Raciocínio Lógico','Administração Pública','Projetos e Governança de TI']);
  assert.deepEqual(subjectsOf(result,result.roles[0].id)[2].topics,['Planejamento','Lei nº 14.133/2021','Art. 37 da Constituição']);
});

test('FCC: "apenas" e "exceto" por número de cargo, e cargo sem título de matéria',()=>{
  const result=analyze(`CONTEÚDO PROGRAMÁTICO
CONHECIMENTOS GERAIS – PARA TODOS OS CARGOS
LÍNGUA PORTUGUESA: Ortografia. Crase.
CONHECIMENTOS GERAIS – para todos os cargos, EXCETO:
1 – Analista Judiciário – Área Judiciária e
NOÇÕES DE ADMINISTRAÇÃO: Gestão de pessoas.
CONHECIMENTOS GERAIS – APENAS para os cargos:
1 – Analista Judiciário – Área Judiciária
NOÇÕES DE INFORMÁTICA: Redes (internet; intranet). Segurança.
CONHECIMENTOS ESPECÍFICOS
1 – Analista Judiciário – Área JUDICIÁRIA
DIREITO PENAL: Crimes contra a vida.
2 – Analista Judiciário – Área Apoio Especializado – Especialidade ARQUIVOLOGIA
Teoria arquivística. Gestão de documentos.`);
  const [judicial,archives]=result.roles.map(role=>role.id);
  assert.deepEqual(names(result,judicial),['Língua Portuguesa','Noções de Informática','Direito Penal']);
  assert.deepEqual(names(result,archives),['Língua Portuguesa','Noções de Administração','Arquivologia']);
  assert.deepEqual(subjectsOf(result,judicial,true)[1].topics,['Redes (internet; intranet)','Segurança']);
});

test('Vunesp: conhecimentos gerais próprios de cada bloco de cargos',()=>{
  const result=analyze(`ANEXO II
CONTEÚDOS PROGRAMÁTICOS
CARGOS: ELETRICISTA E VIGILANTE
CONHECIMENTOS GERAIS
Língua Portuguesa: Crase. Pontuação.
CONHECIMENTOS ESPECÍFICOS
ELETRICISTA
Conhecimentos Específicos: Motores elétricos. Redes elétricas.
VIGILANTE
Conhecimentos Específicos: Ronda.
CARGO: JORNALISTA
CONHECIMENTOS GERAIS
Língua Portuguesa: Coesão.
Atualidades: Fatos recentes.
CONHECIMENTOS ESPECÍFICOS
Conhecimentos Específicos: Teoria da comunicação.`);
  assert.deepEqual(result.roles.map(role=>role.name),['Eletricista','Vigilante','Jornalista']);
  assert.deepEqual(subjectsOf(result,roleNamed(result,'Eletricista')),[{name:'Língua Portuguesa',note:'',topics:['Crase','Pontuação']},{name:'Eletricista',note:'',topics:['Motores elétricos','Redes elétricas']}]);
  assert.deepEqual(names(result,roleNamed(result,'Jornalista')).slice(0,2),['Língua Portuguesa','Atualidades']);
});

test('Cesgranrio: eixos temáticos e matérias dentro do texto corrido',()=>{
  const result=analyze(`ANEXO IV - CONTEÚDOS PROGRAMÁTICOS
CONHECIMENTOS GERAIS
1 POLÍTICAS PÚBLICAS 1.1 Conceitos. 1.2 Ciclos. 2 ÉTICA E INTEGRIDADE 2.1 Valores. 3 DIVERSIDADE
NA SOCIEDADE 3.1 Desafios. 3.2 Inclusão.
CONHECIMENTOS ESPECÍFICOS
BLOCO 4: TRABALHO E SAÚDE
EIXO TEMÁTICO 1 – GESTÃO GOVERNAMENTAL
1 Planejamento. 2 Governança.
EIXO TEMÁTICO 2 – DIREITO DO TRABALHO
1 Contrato. 2 Jornada.`);
  assert.deepEqual(names(result,null),['Políticas Públicas','Ética e Integridade','Diversidade na Sociedade','Gestão Governamental','Direito do Trabalho']);
  assert.deepEqual(subjectsOf(result,null)[2].topics,['Desafios','Inclusão']);
});

test('Idecan: títulos soltos em caixa alta e matérias por nível',()=>{
  const result=analyze(`ANEXO II
CONTEÚDOS PROGRAMÁTICOS
CONTEÚDO COMUM A TODOS OS CARGOS DE NÍVEL FUNDAMENTAL
LÍNGUA PORTUGUESA
Sílaba e tonicidade. Ortografia.
CONTEÚDO COMUM A TODOS OS CARGOS DE NÍVEL MÉDIO/ TÉCNICO E
SUPERIOR
LÍNGUA PORTUGUESA
Regência. Coesão.
CONTEÚDO ESPECÍFICO AOS CARGOS DE NÍVEL SUPERIOR
MÉDICO
Clínica geral. Ética médica.
PROFESSOR DE EDUC. INFANTIL
Desenvolvimento da criança.`);
  assert.deepEqual(result.roles.map(role=>role.name),['Médico','Professor de Educ. Infantil','Cargos de nível fundamental','Cargos de nível médio']);
  assert.deepEqual(subjectsOf(result,roleNamed(result,'Médico')).map(subject=>subject.topics),[['Regência','Coesão'],['Clínica geral','Ética médica']]);
  assert.deepEqual(subjectsOf(result,roleNamed(result,'fundamental'))[0].topics,['Sílaba e tonicidade','Ortografia']);
});

test('faixa de cargos limita as matérias básicas',()=>{
  const result=analyze(`DOS OBJETOS DE AVALIAÇÃO
CARGO 1: DELEGADO DE POLÍCIA
DIREITO PENAL: 1 Crimes. 2 Penas.
CARGOS 2 A 3: PERITO CRIMINAL
CONHECIMENTOS BÁSICOS
INFORMÁTICA: 1 Redes. 2 Backup.
CONHECIMENTOS ESPECÍFICOS
CARGO 2: PERITO CRIMINAL - ÁREA 1: CONTÁBIL
1 Auditoria. 2 Custos.`);
  assert.deepEqual(names(result,roleNamed(result,'Delegado')),['Direito Penal']);
  assert.deepEqual(names(result,roleNamed(result,'Contábil')),['Informática','Contábil']);
});

test('cabeçalho, rodapé e número de página não entram nos assuntos',()=>{
  const page=(number,lines)=>[`PREFEITURA DE EXEMPLO`,...lines,`Página ${number} de 5`].map(text=>({text,page:number}));
  const result=plain(parser.analyze([
    ...page(1,['1 DISPOSIÇÕES','Texto comum do edital.']),...page(2,['Outras regras.']),...page(3,['CONTEÚDO PROGRAMÁTICO','LÍNGUA PORTUGUESA: Emprego dos sinais de']),
    ...page(4,['pontuação. Crase.','MATEMÁTICA: Juros.']),...page(5,['Razão e proporção.'])]));
  assert.deepEqual(subjectsOf(result,null).map(subject=>subject.topics),[['Emprego dos sinais de pontuação','Crase'],['Juros','Razão e proporção']]);
});

test('recupera letras que a fonte do PDF perde',()=>{
  assert.equal(parser.repairText('administra\0vo, Esta\0s\0ca, bene\0cios, so\0ware, \0tulo e Jus\0ça'),'administrativo, Estatística, benefícios, software, título e Justiça');
});

test('texto sem matérias não inventa resultado',()=>{
  assert.equal(analyze('O candidato deverá chegar com antecedência. Levar documento com foto.').stats.subjects,0);
  assert.equal(analyze('').stats.subjects,0);
});

test('aceita quebras de linha de qualquer sistema',()=>{
  const text=['CONTEÚDO PROGRAMÁTICO','DIREITO CIVIL: Contratos.','MATEMÁTICA: Juros.'];
  for(const code of [[13],[10],[13,10]])assert.deepEqual(names(analyze(text.join(String.fromCharCode(...code))),null),['Direito Civil','Matemática']);
});

test('rodapé do Diário Oficial sai, assunto parecido fica',()=>{
  const result=analyze(`CONTEÚDO PROGRAMÁTICO
SEGURANÇA DA INFORMAÇÃO: Criptografia. Certificação digital e
Infraestrutura de Chaves Públicas (ICP-Brasil).
Este documento pode ser verificado no endereço eletrônico
Documento assinado digitalmente conforme MP
Backup.`);
  assert.deepEqual(subjectsOf(result,null)[0].topics,['Criptografia','Certificação digital e Infraestrutura de Chaves Públicas (ICP-Brasil)','Backup']);
});

test('respeita o limite de 180 caracteres por assunto',()=>{
  const result=analyze(`CONTEÚDO PROGRAMÁTICO\nDIREITO CIVIL: ${'Responsabilidade civil do Estado '.repeat(12)}. Contratos.`);
  assert.ok(subjectsOf(result,null)[0].topics.every(topic=>topic.length<=180));
});
