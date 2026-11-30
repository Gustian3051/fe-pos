// Membuat tipe TypeScript dari Swagger 2.0 backend.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import openapiTS, { astToString } from 'openapi-typescript'
import converter from 'swagger2openapi'

const source = process.env.SWAGGER ?? '../be-pos/docs/swagger/swagger.json'
const swagger = JSON.parse(await readFile(source, 'utf8'))
const { openapi } = await converter.convertObj(swagger, { patch: true, warnOnly: true })
const output = astToString(await openapiTS(openapi))
await mkdir('src/lib/api', { recursive: true })
await writeFile('src/lib/api/schema.d.ts', `// Dibuat oleh "npm run gen:api". Jangan diubah manual.\n${output}`)
console.log('src/lib/api/schema.d.ts diperbarui')
