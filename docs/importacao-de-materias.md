# Importação de matérias

## Pelo PDF do edital

Em **Configurações → Estrutura de matérias → Importar do edital**:

1. Escolha o PDF do edital de abertura ou arraste o arquivo. A leitura acontece no aparelho, sem internet.
2. Se o edital tiver mais de um cargo, escolha o seu. O StudyOS junta as matérias comuns com as específicas dele e respeita avisos como "exceto para o cargo 3".
3. Confira a lista. Dá para desmarcar matérias, trocar nomes e editar os assuntos, um por linha. **Incluir subtópicos** alterna entre a lista completa e uma versão curta.
4. Escolha a prova de destino, ou crie uma nova, e importe. **Baixar JSON** salva a mesma lista em arquivo.

A leitura usa regras escritas para os formatos mais comuns, não inteligência artificial. Foi conferida com nove editais reais, de Cebraspe, FGV, FCC, Vunesp, Cesgranrio e Idecan. Outras bancas podem usar títulos diferentes, por isso a revisão faz parte do processo.

Limites conhecidos:

- PDF escaneado (imagem, sem texto) não é lido. Use a versão original do site da banca ou cole o trecho em **Colar o texto em vez de enviar o PDF**.
- Conteúdo programático publicado em um anexo separado precisa ser enviado no lugar do edital.
- Assuntos com mais de 180 caracteres são encurtados com reticências.

## Por arquivo JSON

Em **Configurações → Estrutura de matérias → Importar JSON**, o StudyOS aceita o arquivo gerado por outro analisador de edital. O formato recomendado para integração é:

```json
{
  "versao": "1.0",
  "categorias": [
    {
      "nome": "Conhecimentos Básicos",
      "materias": [
        {
          "nome": "Língua Portuguesa",
          "assuntos": ["Interpretação de textos", "Gramática"]
        }
      ]
    }
  ]
}
```

Também são aceitos os nomes em inglês (`categories`, `subjects`, `topics`), uma lista plana de `materias` com o campo `categoria` e o formato nativo do StudyOS (`knowledgeAreas` e `subjects`). Nomes repetidos são unidos sem diferenciar maiúsculas, acentos ou espaços extras.

Antes de importar, o usuário escolhe a prova de destino. Se ela já tiver matérias próprias, o StudyOS pede confirmação e substitui somente a estrutura vinculada àquela prova. Matérias de outras provas, conteúdos comuns e históricos de questões, provas, aulas e redações são preservados. Antes da troca, o StudyOS mantém uma cópia local da estrutura anterior e de seus vínculos.

O contrato formal para validação está em [`public/studyos-taxonomy.schema.json`](../public/studyos-taxonomy.schema.json). Campos extras são permitidos, então o analisador pode manter metadados próprios sem impedir a importação.

## Organização depois de importar

- As setas de cada matéria alteram sua posição dentro da categoria. **Mover** transfere a matéria e seus assuntos para outra categoria, preservando os registros históricos.
- O botão **Provas** de cada matéria e o ícone de prova de cada assunto vinculam o conteúdo a um ou mais tipos de prova. Sem vínculo, o conteúdo vale para todas as provas. No cadastro de provas e simulados, a lista de matérias segue o tipo selecionado.
- **Todas as provas** mostra a árvore completa; cada prova cadastrada abre uma visão só com as matérias gerais ou vinculadas a ela. A última visão escolhida é lembrada no computador.
