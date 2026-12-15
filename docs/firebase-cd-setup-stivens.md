# Configuración única: despliegue automático de GitHub Actions a Firebase (`proyectos-sbc-iot`)

> **Para el agente de programación que ejecuta este documento.** Lo ejecutas en nombre de Stivens, propietario (Owner) del
> proyecto de Firebase `proyectos-sbc-iot`, que inicia sesión con su cuenta institucional `@unimayor.edu.co`. El documento es
> autosuficiente: no necesitas el repositorio de código. Lee las reglas completas antes del primer comando.

## 1. Propósito

Los flujos de GitHub Actions del repositorio `CT-Zodiako/banco-proyectos-unimayor` van a desplegar automáticamente Firebase Hosting
y las reglas de Firestore en `proyectos-sbc-iot` cada vez que el CI pase en la rama `master`. Esto reemplaza a Railway. GitHub se
autentica con Workload Identity Federation: Google solo acepta tokens de ese repositorio, en `master` (de un push, de la ejecución
semanal programada o de una ejecución manual), y no existe ninguna clave de
larga duración. Este documento crea, una sola vez, la cuenta de servicio y la federación que lo permiten.

## 2. Reglas para el agente

1. **Paso a paso.** Ejecuta los pasos en orden, un comando a la vez. Después de cada paso ejecuta su verificación y compárala con la
   salida esperada. **Si la salida es distinta o aparece un error que no está en la tabla de errores del paso, detente** y muestra
   al humano el comando, la salida completa y lo que esperabas.
2. **Nada fuera de la lista.** Pregunta al humano antes de ejecutar cualquier comando que no aparezca en este documento, incluidos
   los de corrección que se te ocurran.
3. **Nunca** concedas `roles/owner`, `roles/editor` ni ningún otro rol que no aparezca aquí, a nadie. Nunca habilites la facturación
   ni cambies el plan del proyecto (Spark).
4. **No toques** los datos de Firestore, las reglas, los índices, la configuración de Authentication ni el contenido de Hosting. No
   ejecutes `firebase deploy` ni ningún comando de `firebase-tools`: el primer despliegue lo hará GitHub Actions.
5. **Claves.** Este procedimiento no crea claves. Solo la sección 7 (alternativa) crea una, y únicamente si el humano lo aprueba.
   Nunca muestres el contenido de un archivo de clave JSON (`cat`, `less`, editor, registro), nunca lo copies a un repositorio, a un
   correo, a un chat ni a esta conversación.
6. **Idempotencia.** Si un recurso ya existe (`ALREADY_EXISTS`, `already exists`, código 409), **no lo borres ni lo vuelvas a
   crear**: ejecuta la verificación del paso. Si coincide con lo esperado, continúa; si no coincide, detente y pregunta al humano.
   Volver a ejecutar un `add-iam-policy-binding` que ya existe no cambia nada y es seguro.
7. **Una sola sesión de terminal.** Los comandos usan variables de shell (bash). Si abres una terminal nueva o se reinicia la
   sesión, vuelve a ejecutar el bloque de variables de la sección 3.5 antes de seguir.
8. Los cambios de IAM pueden tardar unos minutos en propagarse; eso es normal y no requiere repetir pasos.

## 3. Requisitos previos

### 3.1 Terminal con `gcloud`

La opción más simple en cualquier sistema operativo es **Cloud Shell** (https://console.cloud.google.com, botón «Activar Cloud
Shell»): ya trae `gcloud` y bash. Si se usa una terminal local:

- macOS: `brew install --cask gcloud-cli`, o el instalador de https://cloud.google.com/sdk/docs/install
- Linux: https://cloud.google.com/sdk/docs/install (paquetes `apt`/`dnf` o archivo comprimido)
- Windows: instalador de https://cloud.google.com/sdk/docs/install. Los comandos de este documento son de **bash**: ejecútalos en
  Cloud Shell, WSL o Git Bash, no en PowerShell ni en `cmd`.

Verificación:

```bash
gcloud --version
```

Esperado: una primera línea `Google Cloud SDK <versión>`. Si dice `command not found`, la instalación no terminó o la terminal no
se reinició.

### 3.2 Iniciar sesión con la cuenta propietaria

En Cloud Shell la sesión ya está iniciada; verifica igual. En una terminal local:

```bash
gcloud auth login
```

Se abre el navegador: el humano elige su cuenta `@unimayor.edu.co` que es propietaria del proyecto. Verificación:

```bash
gcloud config get-value account
```

Esperado: la cuenta `...@unimayor.edu.co` de Stivens. Si aparece otra cuenta, ejecuta `gcloud auth login` de nuevo y pide al
humano que elija la correcta (o `gcloud config set account <cuenta>` si ya estaba autenticada).

### 3.3 Proyecto por defecto

```bash
gcloud config set project proyectos-sbc-iot
gcloud config get-value project
```

Esperado: `proyectos-sbc-iot`. Si responde que no tienes acceso o que el proyecto no existe, la cuenta no es la correcta: vuelve a
3.2.

### 3.4 Confirmar el rol Owner

```bash
gcloud projects get-iam-policy proyectos-sbc-iot \
  --flatten='bindings[].members' \
  --filter="bindings.members:user:$(gcloud config get-value account)" \
  --format='value(bindings.role)'
```

Esperado: la lista incluye `roles/owner`. Si el comando falla con `PERMISSION_DENIED`, o la lista no incluye `roles/owner`, detente:
puede que el rol venga de un grupo o de la organización (pregunta al humano si es así) o que la cuenta no sea la propietaria.

### 3.5 Variables (vuelve a ejecutar este bloque en cada terminal nueva)

```bash
PROJECT_ID=proyectos-sbc-iot
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
POOL=github
PROVIDER=banco-proyectos
SA=github-deploy
SA_EMAIL="${SA}@${PROJECT_ID}.iam.gserviceaccount.com"
REPO_ID=1440599331     # id numérico de GitHub del repositorio CT-Zodiako/banco-proyectos-unimayor
OWNER_ID=71444900      # id numérico de GitHub del propietario CT-Zodiako
echo "PROJECT_NUMBER=${PROJECT_NUMBER} SA_EMAIL=${SA_EMAIL}"
```

Esperado: `PROJECT_NUMBER=` seguido solo de dígitos y `SA_EMAIL=github-deploy@proyectos-sbc-iot.iam.gserviceaccount.com`. Si
`PROJECT_NUMBER` queda vacío, el `gcloud projects describe` falló: vuelve a 3.2–3.3.

Los ids `1440599331` y `71444900` se fijan en vez del nombre porque GitHub nunca los reutiliza: si el repositorio se borrara y
alguien creara otro con el mismo nombre, no sería aceptado. Se pueden comprobar (opcional, solo lectura):

```bash
curl -sfL https://api.github.com/repos/CT-Zodiako/banco-proyectos-unimayor | grep -E '"id": (1440599331|71444900),'
```

Esperado: dos líneas, `"id": 1440599331,` (repositorio) y `"id": 71444900,` (propietario).

## 4. Pasos

### Paso 1. Habilitar las APIs

**Objetivo:** habilitar las APIs que usan la federación y la verificación de permisos de la CLI de Firebase. No requieren
facturación.

```bash
gcloud services enable iam.googleapis.com cloudresourcemanager.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  --project "$PROJECT_ID"
```

**Verificación:**

```bash
gcloud services list --enabled --project "$PROJECT_ID" --format='value(config.name)' \
  | grep -E '^(iam|cloudresourcemanager|iamcredentials|sts)\.googleapis\.com$' | sort
```

Esperado, exactamente estas 4 líneas:

```text
cloudresourcemanager.googleapis.com
iam.googleapis.com
iamcredentials.googleapis.com
sts.googleapis.com
```

| Error | Qué hacer |
|---|---|
| `PERMISSION_DENIED` / `serviceusage.services.enable` | La cuenta no es Owner del proyecto: vuelve a 3.4. |
| Mensaje sobre facturación (`billing`, `Billing account ... is not found`, `requires billing`) | Estas 4 APIs no la requieren en el plan Spark. **No habilites la facturación.** Revisa que el comando sea exactamente el de arriba (sin otras APIs) y, si persiste, detente y pregunta. |
| Una API falta en la verificación | Espera un minuto y repite la verificación; si sigue faltando, repite el comando `enable` una vez. |

### Paso 2. Crear la cuenta de servicio

**Objetivo:** la identidad con la que GitHub Actions despliega.

```bash
gcloud iam service-accounts create "$SA" --project "$PROJECT_ID" \
  --display-name "GitHub Actions deploy (banco-proyectos-unimayor)"
```

**Verificación:**

```bash
gcloud iam service-accounts describe "$SA_EMAIL" --project "$PROJECT_ID" --format='value(email,disabled)'
```

Esperado: `github-deploy@proyectos-sbc-iot.iam.gserviceaccount.com` (y `False`, o nada, en la segunda columna).

| Error | Qué hacer |
|---|---|
| `already exists` | Ejecuta la verificación. Si el correo coincide y no está deshabilitada (`True`), continúa. Si está deshabilitada, detente y pregunta. |
| `PERMISSION_DENIED` / `iam.serviceAccounts.create` | Vuelve a 3.4. |
| `API [iam.googleapis.com] not enabled` | Vuelve al paso 1. |

### Paso 3. Conceder los 4 roles del proyecto a la cuenta de servicio

**Objetivo:** solo los permisos que necesita `firebase deploy --only hosting,firestore:rules`:

- `roles/firebasehosting.admin`: sube y publica Hosting.
- `roles/firebaserules.admin`: publica las reglas de Firestore.
- `roles/datastore.indexAdmin`: la CLI comprueba los permisos `datastore.indexes.*` antes de cualquier despliegue de `firestore`
  (también solo reglas). La cuenta **no** recibe acceso a los datos.
- `roles/serviceusage.apiKeysViewer`: Firebase lo exige para desplegar con la CLI.

```bash
for ROLE in roles/firebasehosting.admin roles/firebaserules.admin roles/datastore.indexAdmin roles/serviceusage.apiKeysViewer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:$SA_EMAIL" --role "$ROLE" --condition=None
done
```

Cada vuelta imprime la política completa del proyecto; es normal.

**Verificación:**

```bash
gcloud projects get-iam-policy "$PROJECT_ID" \
  --flatten='bindings[].members' \
  --filter="bindings.members:serviceAccount:${SA_EMAIL}" \
  --format='value(bindings.role)' | sort
```

Esperado, exactamente estas 4 líneas (ni más ni menos):

```text
roles/datastore.indexAdmin
roles/firebasehosting.admin
roles/firebaserules.admin
roles/serviceusage.apiKeysViewer
```

| Error | Qué hacer |
|---|---|
| `Service account ... does not exist` justo después del paso 2 | La cuenta recién creada aún no se propagó: espera 60 segundos y repite el bucle. |
| `One or more users named in the policy do not belong to a permitted customer` | Política de organización de dominios permitidos (`iam.allowedPolicyMemberDomains`). Detente: lo resuelve TI de Unimayor, no el propietario del proyecto. |
| `PERMISSION_DENIED` / `setIamPolicy` | Vuelve a 3.4. |
| La verificación muestra un rol de más (por ejemplo `roles/editor`) | No lo quites por tu cuenta: detente y muéstralo al humano. |

### Paso 4. Crear el pool de Workload Identity

**Objetivo:** el contenedor de identidades externas (GitHub).

```bash
gcloud iam workload-identity-pools create "$POOL" --project "$PROJECT_ID" --location global \
  --display-name "GitHub Actions"
```

**Verificación:**

```bash
gcloud iam workload-identity-pools describe "$POOL" --project "$PROJECT_ID" --location global --format='value(name,state)'
```

Esperado: `projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/github` y `ACTIVE`.

| Error | Qué hacer |
|---|---|
| `already exists` y la verificación dice `ACTIVE` | Continúa. |
| `already exists` y la verificación dice `DELETED` | Se borró hace menos de 30 días y el id sigue reservado. Con aprobación del humano: `gcloud iam workload-identity-pools undelete "$POOL" --project "$PROJECT_ID" --location global` y repite la verificación. |
| Error que menciona `constraints/iam.workloadIdentityPoolProviders` u otra política del mismo tipo (por ejemplo `constraints/iam.workloadIdentityPoolAwsAccounts`) | La organización bloquea la federación. Detente y ve a la sección 7. |
| `API [iam.googleapis.com] not enabled` | Vuelve al paso 1. |

### Paso 5. Crear el proveedor OIDC de GitHub

**Objetivo:** aceptar tokens de GitHub **solo** del repositorio `CT-Zodiako/banco-proyectos-unimayor` (id `1440599331`, propietario
`CT-Zodiako`, id `71444900`), **solo** de la rama `master` y **solo** de los eventos `push`, `schedule` (la actualización semanal)
y `workflow_dispatch` (ejecución manual). La condición usa los claims `ref`, `repository_id`, `repository_owner_id` y `event_name`,
no `sub`; por eso también acepta el job de despliegue de GitHub, que corre en el entorno `production` (su `sub` termina en
`:environment:production` y su `ref` sigue siendo `refs/heads/master`).

```bash
gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" --display-name "banco-proyectos-unimayor" \
  --issuer-uri "https://token.actions.githubusercontent.com" \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.repository_id=assertion.repository_id,attribute.repository_owner_id=assertion.repository_owner_id,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository_id == '1440599331' && assertion.repository_owner_id == '71444900' && assertion.ref == 'refs/heads/master' && assertion.event_name in ['push', 'schedule', 'workflow_dispatch']"
```

**Verificación** (dos comandos: el formato `yaml` parte una condición larga en varias líneas, por eso la condición se revisa
aparte con `value`, que la imprime en una sola línea):

```bash
gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" --format='value(attributeCondition)'
```

Esperado, exactamente esta única línea:

```text
assertion.repository_id == '1440599331' && assertion.repository_owner_id == '71444900' && assertion.ref == 'refs/heads/master' && assertion.event_name in ['push', 'schedule', 'workflow_dispatch']
```

```bash
gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" --format='yaml(attributeMapping,oidc.issuerUri,state)'
```

Esperado (el orden de las claves puede variar):

```text
attributeMapping:
  attribute.ref: assertion.ref
  attribute.repository: assertion.repository
  attribute.repository_id: assertion.repository_id
  attribute.repository_owner_id: assertion.repository_owner_id
  google.subject: assertion.sub
oidc:
  issuerUri: https://token.actions.githubusercontent.com
state: ACTIVE
```

| Error | Qué hacer |
|---|---|
| `already exists` | Ejecuta la verificación. Si coincide exactamente, continúa. Si la condición o el mapeo son distintos, **no lo borres**: detente y muestra la diferencia al humano. |
| `already exists` y `state: DELETED` | Con aprobación del humano: `gcloud iam workload-identity-pools providers undelete "$PROVIDER" --project "$PROJECT_ID" --location global --workload-identity-pool "$POOL"`, y vuelve a verificar. |
| `FAILED_PRECONDITION` que menciona `constraints/iam.workloadIdentityPoolProviders` | La organización solo permite ciertos emisores OIDC. Detente. Opciones para el humano: pedir a TI de Unimayor que permita `https://token.actions.githubusercontent.com` en esa política, o usar la sección 7. |
| `INVALID_ARGUMENT` sobre la condición o el mapeo | El comando se alteró al copiarlo (comillas). Vuelve a copiarlo tal cual; no cambies la condición. |
| `NOT_FOUND` del pool | Vuelve al paso 4. |

Diagnóstico opcional de la política (solo lectura; si falla por permisos, no insistas y reporta el mensaje):

```bash
gcloud org-policies describe iam.workloadIdentityPoolProviders --project "$PROJECT_ID" --effective
```

### Paso 6. Permitir que ese repositorio actúe como la cuenta de servicio

**Objetivo:** que solo las identidades del repositorio con id `1440599331` puedan usar `github-deploy`.

```bash
gcloud iam service-accounts add-iam-policy-binding "$SA_EMAIL" --project "$PROJECT_ID" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository_id/${REPO_ID}"
```

**Verificación:**

```bash
gcloud iam service-accounts get-iam-policy "$SA_EMAIL" --project "$PROJECT_ID" \
  --flatten='bindings[].members' --format='table(bindings.role,bindings.members)'
```

Esperado, exactamente una fila (con el número real del proyecto):

```text
ROLE                            MEMBERS
roles/iam.workloadIdentityUser  principalSet://iam.googleapis.com/projects/<PROJECT_NUMBER>/locations/global/workloadIdentityPools/github/attribute.repository_id/1440599331
```

| Error | Qué hacer |
|---|---|
| El miembro sale con `projects//locations/...` o el comando da `INVALID_ARGUMENT` | `PROJECT_NUMBER` está vacío: ejecuta el bloque 3.5 y repite el paso. |
| La verificación muestra otras filas | No las borres: detente y muéstralas al humano. |
| `One or more users named in the policy do not belong to a permitted customer` | Política de dominios permitidos de la organización: detente; lo resuelve TI de Unimayor, o la sección 7. |

### Paso 7. Verificación final

```bash
echo "== Roles del proyecto de ${SA_EMAIL}"
gcloud projects get-iam-policy "$PROJECT_ID" --flatten='bindings[].members' \
  --filter="bindings.members:serviceAccount:${SA_EMAIL}" --format='value(bindings.role)' | sort
echo "== Quién puede usar la cuenta de servicio"
gcloud iam service-accounts get-iam-policy "$SA_EMAIL" --project "$PROJECT_ID" \
  --flatten='bindings[].members' --format='table(bindings.role,bindings.members)'
echo "== Proveedor"
gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" --format='yaml(name,state)'
echo "== Condición del proveedor"
gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" --format='value(attributeCondition)'
```

Esperado: los 4 roles del paso 3, la fila única del paso 6, el proveedor con `state: ACTIVE` y, bajo «Condición del proveedor»,
exactamente la línea única de la condición del paso 5. Si todo coincide, pasa a la sección 5.

## 5. Qué devolver

Imprime el primer valor con:

```bash
gcloud iam workload-identity-pools providers describe "$PROVIDER" --project "$PROJECT_ID" --location global \
  --workload-identity-pool "$POOL" --format='value(name)'
```

Envía a Cristian (administrador del repositorio) este bloque, con el número real del proyecto en lugar de `<number>`:

```text
GCP_WORKLOAD_IDENTITY_PROVIDER=projects/<number>/locations/global/workloadIdentityPools/github/providers/banco-proyectos
GCP_DEPLOY_SERVICE_ACCOUNT=github-deploy@proyectos-sbc-iot.iam.gserviceaccount.com
```

Estos dos valores **no son secretos** (son identificadores; sin la federación configurada no sirven para nada): se pueden enviar por
correo o chat. Si se usó la sección 7, no se envía este bloque sino la clave, por el canal seguro acordado.

## 6. Qué pasa después

1. Cristian crea el entorno de GitHub `production` (GitHub → *Settings* → *Environments* → *New environment*) y en *Deployment
   branches and tags* elige *Selected branches and tags* con la regla de rama `master`, sin revisores obligatorios (el despliegue es
   automático). Así ninguna otra rama puede ejecutar el job `deploy` ni leer sus secretos.
2. Cristian crea las dos variables del repositorio (GitHub → *Settings* → *Secrets and variables* → *Actions* → *Variables*):
   `GCP_WORKLOAD_IDENTITY_PROVIDER` y `GCP_DEPLOY_SERVICE_ACCOUNT` (variables del repositorio, no del entorno).
3. Desactiva el despliegue automático de Railway **antes** de la fusión (la nueva `master` ya no tiene Dockerfile).
4. Fusiona la rama en `master` mediante un pull request con el CI en verde.
5. El primer job `deploy` (*Actions* → *CI* → el push a `master`) es la prueba real de esta configuración; después se revisa el sitio
   https://proyectos-sbc-iot.web.app. Si el job falla con un error de permisos justo después de esta configuración, puede ser la
   propagación de IAM: unos minutos después se vuelve a ejecutar el job o, si `master` ya avanzó, *Actions* → *Deploy* → *Run workflow*
   en `master` (el despliegue nunca publica un commit más viejo que la punta de `master`).
6. Solo entonces se elimina el servicio de Railway.

**Authentication no necesita cambios:** el dominio de producción sigue siendo `proyectos-sbc-iot.web.app`, que ya está en los
dominios autorizados. No modifiques la configuración de Authentication.

### Cómo deshacer todo (solo si el humano lo pide)

Los comandos `delete` piden confirmación (responde solo con la aprobación del humano); no añadas `--quiet`. Orden: primero los permisos, luego los recursos.

```bash
gcloud iam service-accounts remove-iam-policy-binding "$SA_EMAIL" --project "$PROJECT_ID" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL}/attribute.repository_id/${REPO_ID}"
gcloud iam workload-identity-pools providers delete "$PROVIDER" --project "$PROJECT_ID" --location global --workload-identity-pool "$POOL"
gcloud iam workload-identity-pools delete "$POOL" --project "$PROJECT_ID" --location global
for ROLE in roles/firebasehosting.admin roles/firebaserules.admin roles/datastore.indexAdmin roles/serviceusage.apiKeysViewer; do
  gcloud projects remove-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:$SA_EMAIL" --role "$ROLE" --condition=None
done
gcloud iam service-accounts delete "$SA_EMAIL" --project "$PROJECT_ID"
```

El pool y el proveedor borrados quedan reservados 30 días (se recuperan con `undelete`). Las APIs del paso 1 pueden quedar
habilitadas. Después, Cristian borra las dos variables del repositorio (o el secreto del entorno `production` de la sección 7).

## 7. Alternativa: solo si una política de la organización bloquea la federación

Úsala **solo** si el paso 4, 5 o 6 falló por una política de organización y el humano aprueba esta vía. Requiere los pasos 1, 2 y 3
completos (la misma cuenta de servicio y los mismos 4 roles). Una clave es una contraseña de larga duración: es la opción menos
segura.

1. Crea la clave **fuera de cualquier repositorio** y con permisos solo para el usuario. No muestres su contenido:

   ```bash
   KEY_FILE="$HOME/github-deploy-key.json"
   gcloud iam service-accounts keys create "$KEY_FILE" --iam-account "$SA_EMAIL" --project "$PROJECT_ID"
   chmod 600 "$KEY_FILE"
   ```

   Verificación (muestra solo metadatos, no la clave):

   ```bash
   gcloud iam service-accounts keys list --iam-account "$SA_EMAIL" --project "$PROJECT_ID" --managed-by=user
   ```

   Esperado: una fila con un `KEY_ID` nuevo. Si aparece `Key creation is not allowed on this service account` o
   `constraints/iam.disableServiceAccountKeyCreation`, la organización también bloquea las claves: detente; ninguna de las dos vías
   es posible sin TI de Unimayor.

2. **Entrega de la clave (lo hace el humano, no el agente).** Opción preferida: Cristian da a Stivens acceso temporal a la
   configuración del repositorio y Stivens pega el archivo completo en el secreto. Si no, Stivens se la entrega a Cristian **solo**
   por un canal seguro que Cristian proponga y ambos acuerden; **nunca** por correo ni chat en texto plano. Cristian (o Stivens con
   acceso temporal) la guarda como **secreto del entorno** `production`, con el nombre `FIREBASE_SERVICE_ACCOUNT` (GitHub →
   *Settings* → *Environments* → `production` → *Environment secrets* → *Add environment secret*); **nunca** como secreto del
   repositorio, que un flujo de cualquier rama podría leer. El entorno `production` debe existir antes con la regla de rama `master`
   (sección 6, punto 1). Deja **vacías** las variables `GCP_WORKLOAD_IDENTITY_PROVIDER` y
   `GCP_DEPLOY_SERVICE_ACCOUNT`.

3. Cuando el humano confirme que el secreto quedó guardado, borra el archivo local:

   ```bash
   rm -f "$KEY_FILE" && ls "$KEY_FILE"
   ```

   Esperado: `No such file or directory`.

**Rotación y retiro.** Borra la clave en cuanto la federación funcione, si se filtra o si ya no se usa:

```bash
gcloud iam service-accounts keys list --iam-account "$SA_EMAIL" --project "$PROJECT_ID" --managed-by=user
gcloud iam service-accounts keys delete <KEY_ID> --iam-account "$SA_EMAIL" --project "$PROJECT_ID"
```

Para rotarla: crea una nueva (punto 1), reemplaza el secreto (punto 2), borra el archivo local (punto 3) y luego borra la clave
anterior con su `KEY_ID`.
