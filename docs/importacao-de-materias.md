# Importação de matérias por JSON

Em **Configurações → Estrutura de matérias**, o StudyOS aceita o arquivo gerado por um analisador de edital. O formato recomendado para integração é:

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
