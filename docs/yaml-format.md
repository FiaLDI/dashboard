# Формат YAML трекера Ascent

Документ описывает файл импорта для `apps/tracker`. Это каркас полей, не программа обучения. Содержательные задачи, оценки, контрольные вопросы и материалы пишет пользователь.

Импорт идемпотентный: повторная загрузка того же файла не создаёт дубли.

Обычный seed и демо хранятся отдельно:

- обычный seed создаёт пустой план без задач;
- демо лежит в `apps/tracker/demo/ascent-demo.yaml` и поднимается только командой `seed:demo` в тестовую базу;
- каталог `learning/` агент не заполняет.

## Команды

```bash
# Обычный seed в базу ascent: план, месяцы, навыки, пустые дни.
pnpm --filter tracker seed

# Импорт YAML пользователя. Демо-файл в обычную базу ascent не принимается.
pnpm --filter tracker import:yaml -- path/to/file.yaml

# Демо только в ascent_test или ascent_demo на порту 55432.
pnpm --filter tracker seed:demo
```

## Корень файла

| Поле | Тип | Смысл |
| --- | --- | --- |
| `demo` | boolean | `true` только у демонстрационного файла |
| `plan` | объект | период, пояс, грейды, общий бюджет |
| `months` | список | месячные бюджеты и темы |
| `skills` | список | навыки: имя, старт, цель, бюджет |
| `tasks` | список | задачи плана |
| `assessments` | список | проверки знаний |

Пустой файл или файл только с `plan` допустим.

## `plan`

```yaml
plan:
  startsOn: "2027-01-01"
  endsOn: "2027-06-30"
  timeZone: Europe/Moscow
  startGrade: middle
  targetGrade: middle_plus
  totalBudgetMinutes: 10140
```

Грейды: `junior`, `junior_plus`, `middle_minus`, `middle`, `middle_plus`, `senior`, `staff`.

Даты — календарные `YYYY-MM-DD`. Если план уже есть, импорт его не пересоздаёт.

## `months`

```yaml
months:
  - year: 2027
    month: 1
    topic: ""
    budgetMinutes: 1560
```

`month` — число от 1 до 12. `budgetMinutes` — целое неотрицательное число минут. Пустая `topic` допустима: тему пользователь вводит сам.

## `skills`

```yaml
skills:
  - name: "PostgreSQL"
    startScore: 3
    targetScore: 5
    budgetMinutes: 1500
```

`startScore` и `targetScore` — целые от 1 до 7. Навык с тем же `name` повторно не создаётся.

## `tasks`

```yaml
tasks:
  - key: DEV-001
    title: "Пример поля title"
    plannedOn: "2027-01-04"
    estimateMinutes: 90
    status: planned
    type: practice
    description: ""
    acceptanceCriteria: ""
    primarySkill: "PostgreSQL"
    extraSkills: []
    notes: ""
    result: ""
    worklogs:
      - workedOn: "2027-01-04"
        minutes: 35
        comment: ""
    pullRequests:
      - owner: example-owner
        repo: example-repo
        number: 1
        url: ""
        title: ""
```

- `key` необязателен. Если задан, повторный импорт ищет задачу по ключу.
- Без `key` повтор ищет задачу по дате `plannedOn` и `title`.
- `status`: `planned`, `in_progress`, `done`.
- `type`: `theory`, `practice`, `design`, `experiment`, `review`. Если поля нет, импорт ставит `practice`. Неизвестный тип — отказ импорта.
- `estimateMinutes` и `minutes` worklog — целые положительные минуты.
- `primarySkill` и `extraSkills` ссылаются на `skills[].name`.
- Pull request уникален по `owner` / `repo` / `number`.

Существующая задача при повторном импорте не перезаписывается, в том числе её тип.

## `assessments`

Запланированная проверка — будущая запись без баллов. `results: []` или отсутствие поля `results` допустимы. У такой проверки пустые `outcome` и `evidence`. Если при пустых результатах указаны непустые `outcome` или `evidence`, импорт отказывает: будущая проверка не содержит результат. Баллы не создаются, текущий балл навыка не меняется.

```yaml
assessments:
  - assessedOn: "2027-02-27"
    kind: question
    cadence: monthly
    prompt: "Пример поля prompt"
    outcome: ""
    evidence: ""
    taskKey: DEV-001
    results: []
```

Проверка с баллами — запись уже прошедшего результата.

```yaml
assessments:
  - assessedOn: "2027-01-30"
    kind: question
    cadence: adhoc
    prompt: "Пример поля prompt"
    outcome: ""
    evidence: ""
    taskKey: DEV-001
    results:
      - skill: "PostgreSQL"
        score: 3
```

- `kind`: `question` или `experiment`.
- `cadence`: `monthly`, `quarterly`, `adhoc`.
- `prompt` обязателен и в примере оставлен каркасом поля.
- Повтор ищет проверку по `assessedOn`, `kind` и `prompt`.
- `score` — целое от 1 до 7.

Балл навыка меняется только записью проверки с баллами. Часы, PR и закрытые задачи оценку не повышают.

## Пример файла

Полный каркас лежит в `apps/tracker/demo/import-example.yaml`. Демонстрационные примеры макета — в `apps/tracker/demo/ascent-demo.yaml`.
