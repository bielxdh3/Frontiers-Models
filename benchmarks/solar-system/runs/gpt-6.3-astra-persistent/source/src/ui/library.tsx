import {
  BookOpen as BookIcon,
  Download,
  Copy as Duplicate,
  Edit3,
  Eye,
  Plus,
  Save,
  Search,
  Share2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { app as a, type Collection } from '../controller'
import { calendar, has, iso } from '../locale'
import { saveText } from '../media'
import { type Entry, type SceneFile } from '../state'
import { BodySelect, Button, Copy, Dialog, Icon, Info, Metrics, Note, Segments, Switch, Thumb } from './bits'
import { ObjectRow } from './navigation'
const day = (time: number) =>
  calendar(time, a.prefs.lang, a.prefs.date) + ' · ' + iso(time).slice(11, 19) + ' UTC'
const scale = (s: string) =>
  s === 'explore' ? a.l.tr('Exploração', 'Exploration') : a.l.tr('Relativa', 'Relative')
const title = (id: Collection) =>
  ({
    view: a.l.tr('Vistas', 'Views'),
    mark: a.l.tr('Marcadores', 'Bookmarks'),
    note: a.l.tr('Notas', 'Notes'),
    experiment: a.l.tr('Experimentos', 'Experiments'),
    favorites: a.l.tr('Favoritos', 'Favorites'),
    transfer: a.l.tr('Meus dados', 'My data'),
  })[id]
const saveFile = (scene: SceneFile) => saveText(JSON.stringify(scene, null, 2), 'observatory-scene.json')
const exportAll = () => saveText(JSON.stringify(a.library), 'observatory-data.json')
function NativeShare({ scene }: { scene: SceneFile }) {
  const { tr } = a.l
  const files =
    typeof File === 'function'
      ? [new File([JSON.stringify(scene)], 'observatory-scene.json', { type: 'application/json' })]
      : []
  let available = false
  try {
    available = !!files.length && !!navigator.share && !!navigator.canShare?.({ files })
  } catch {}
  if (!available)
    return (
      <small>
        {tr(
          'Compartilhamento nativo de arquivo indisponível. Use o download ou a cópia.',
          'Native file sharing unavailable. Use download or copy.',
        )}
      </small>
    )
  return (
    <Button
      icon={Share2}
      onClick={async () => {
        try {
          await navigator.share({ files })
        } catch (error) {
          if ((error as Error).name !== 'AbortError')
            a.toast(
              tr(
                'Compartilhamento indisponível. Baixe o arquivo.',
                'Sharing unavailable. Download the file.',
              ),
            )
        }
      }}
    >
      {tr('Compartilhar arquivo pelo dispositivo', 'Share file with this device')}
    </Button>
  )
}
function ImportPicker() {
  const { tr } = a.l,
    [invalid, setInvalid] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const pending = useRef(0)
  async function read(f?: File) {
    if (!f) return
    const token = ++pending.current
    if (f.size > 2000000) {
      setInvalid(true)
      return
    }
    try {
      const raw = await f.text()
      if (token === pending.current && ['library', 'share'].includes(a.tool || ''))
        setInvalid(!a.previewImport(raw))
    } catch {
      setInvalid(true)
    }
  }
  return (
    <div className="group">
      <input
        type="file"
        hidden
        ref={file}
        accept="application/json,.json"
        aria-label={tr('Arquivo JSON', 'JSON file')}
        onChange={e => {
          read(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <Button icon={Upload} onClick={() => file.current?.click()}>
        {tr('Importar arquivo JSON', 'Import JSON file')}
      </Button>
      {invalid && (
        <Note tone="error">
          {tr(
            'Arquivo ilegível ou incompatível. Use um arquivo do observatório de até 2 MB. Os dados não foram alterados.',
            'Unreadable or incompatible file. Choose an observatory file up to 2 MB. Data is unchanged.',
          )}
        </Note>
      )}
    </div>
  )
}
export function ImportDialog() {
  const { tr, name } = a.l,
    item = a.pendingImport!
  const cancel = () => {
    a.pendingImport = null
    a.update()
  }
  return (
    <Dialog title={tr('Revisar importação', 'Review import')} close={cancel} kind="mini">
      <div className="stack">
        {item.type === 'scene' ? (
          <>
            <Note>
              {tr(
                'Abrir esta vista aplica data, câmera e camadas. Seu diário permanece intacto.',
                'Opening this view applies its date, camera and layers. Your journal stays intact.',
              )}
            </Note>
            <Metrics
              items={[
                [tr('Alvo', 'Target'), name(item.selected || item.camera.target)],
                ['UTC', iso(item.time)],
                [tr('Escala', 'Scale'), scale(item.overlays.scale)],
              ]}
            />
          </>
        ) : (
          <>
            <Note tone="warm">
              {tr(
                'A importação substituirá suas coleções, preferências e progresso locais. Revise os totais antes de confirmar.',
                'Importing will replace your local collections, preferences and progress. Review the totals before confirming.',
              )}
            </Note>
            <Metrics
              items={[
                [title('favorites'), item.favorites.length],
                ...(['view', 'mark', 'note', 'experiment'] as const).map(
                  k => [title(k), item.entries.filter(e => e.type === k).length] as [string, number],
                ),
                [tr('Atividades', 'Activities'), item.activities.length],
              ]}
            />
            <Button icon={Download} onClick={exportAll}>
              {tr('Baixar cópia atual', 'Download current copy')}
            </Button>
          </>
        )}
        <div className="actions">
          <Button data-initial onClick={cancel}>
            {tr('Cancelar', 'Cancel')}
          </Button>
          <Button primary onClick={() => a.acceptImport()}>
            {item.type === 'scene'
              ? tr('Abrir vista', 'Open view')
              : tr('Substituir dados locais', 'Replace local data')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
export function Editor() {
  const { tr, name } = a.l,
    e = a.editor!
  const [error, setError] = useState(false),
    [content, set] = useState(e.note)
  const label = e.original
    ? tr('Editar registro', 'Edit entry')
    : {
        view: tr('Salvar vista', 'Save viewpoint'),
        mark: tr('Marcar instante', 'Bookmark instant'),
        note: tr('Nova anotação', 'New observation'),
        experiment: tr('Salvar experimento', 'Save experiment'),
      }[e.type]
  return (
    <Dialog title={label} kind="mini" close={() => a.cancelEditor()}>
      <form
        className="stack"
        onSubmit={event => {
          event.preventDefault()
          if (!a.saveEditor()) setError(true)
        }}
      >
        <small>
          {e.id ? name(e.id) : tr('Sistema Solar', 'Solar System')} · {day(e.original?.time ?? e.scene.time)}{' '}
          · {scale(e.original?.scale || e.scene.overlays.scale)}
        </small>
        <label className="field">
          <span>{tr('Título', 'Title')}</span>
          <input
            type="text"
            required
            maxLength={90}
            defaultValue={e.title}
            data-initial
            onChange={v => {
              e.title = v.target.value
              setError(false)
            }}
          />
        </label>
        {e.type === 'note' && (
          <>
            <BodySelect
              label={tr('Astro relacionado', 'Associated object')}
              value={e.id ?? 'sun'}
              onChange={id => {
                e.id = id
                a.update()
              }}
            />
            <label className="field">
              <span>
                {tr('Observação', 'Observation')} · {content.length}/2400
              </span>
              <textarea
                value={content}
                required
                maxLength={2400}
                placeholder={tr('O que você observou?', 'What did you observe?')}
                onChange={v => {
                  e.note = v.target.value
                  set(v.target.value)
                  setError(false)
                }}
              />
            </label>
          </>
        )}
        {e.type === 'view' && (
          <Switch
            label={tr('Restaurar data salva', 'Restore saved date')}
            checked={e.restoreDate}
            onChange={v => {
              e.restoreDate = v
              a.update()
            }}
            help={tr(
              'Desative para reenquadrar o alvo na hora da simulação.',
              'Switch off to reframe at the simulation’s current time.',
            )}
          />
        )}
        {e.type === 'experiment' && (
          <Note tone="warm">
            {tr(
              'Parâmetros hipotéticos. Não alteram o catálogo.',
              'Hypothetical parameters. The catalog stays unchanged.',
            )}
          </Note>
        )}
        {error && (
          <Note tone="error">
            {tr(
              'Confira os campos, a câmera e o limite de 500 registros. Use texto simples.',
              'Check the fields, camera and 500-entry limit. Use plain text.',
            )}
          </Note>
        )}
        <div className="actions">
          <Button onClick={() => a.cancelEditor()}>{tr('Cancelar', 'Cancel')}</Button>
          <Button primary type="submit" icon={Save}>
            {tr('Salvar', 'Save')}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
function StorageNotice() {
  const { tr } = a.l
  if (!a.storage) return null
  return (
    <Note tone="warm">
      {a.storage === 'invalid'
        ? tr(
            'O arquivo local contém campos inválidos ou outra versão. Itens incompatíveis foram omitidos. Exporte os itens recuperados ou substitua os dados antigos.',
            'Local data has invalid fields or a different version. Incompatible entries were skipped. Export recovered entries or replace the old data.',
          )
        : tr(
            'Armazenamento indisponível ou cheio. Alterações duram só nesta visita. Exporte uma cópia.',
            'Storage unavailable or full. Changes last for this visit only. Export a copy.',
          )}
      <div className="row">
        <Button onClick={exportAll}>{tr('Exportar', 'Export')}</Button>
        {a.storage === 'invalid' && (
          <Button
            onClick={() =>
              a.ask(
                tr(
                  'Substituir o arquivo inválido pelos registros desta sessão?',
                  'Replace invalid data with the entries in this session?',
                ),
                () => {
                  a.storage = ''
                  a.persist(true)
                },
              )
            }
          >
            {tr('Recuperar', 'Recover')}
          </Button>
        )}
      </div>
    </Note>
  )
}
export function Share() {
  const { tr, name } = a.l
  const scene = a.sceneFile(),
    [text, set] = useState(''),
    [bad, mark] = useState(false)
  return (
    <Dialog title={tr('Compartilhar vista', 'Share view')} kind="mid">
      <div className="stack">
        <Note>
          {tr(
            'A prévia é local. Leve o arquivo ou copie a configuração para outro observatório. Apenas alvo, data, câmera e camadas serão incluídos.',
            'The preview is local. Take a file or copy the configuration to another observatory. It includes only target, date, camera and layers.',
          )}
        </Note>
        <div className="row">
          <Thumb id={scene.selected || scene.camera.target} />
          <b>{name(scene.selected || scene.camera.target)}</b>
          <small>{day(scene.time)}</small>
        </div>
        <div className="actions">
          <Button primary icon={Download} onClick={() => saveFile(scene)}>
            {tr('Baixar vista', 'Download view')}
          </Button>
          <Copy text={JSON.stringify(scene)} />
        </div>
        <NativeShare scene={scene} />
        <Info title={tr('Ver configuração', 'Inspect configuration')}>
          <textarea
            readOnly
            aria-label={tr('Vista em JSON', 'Scene JSON')}
            value={JSON.stringify(scene, null, 2)}
          />
        </Info>
        <hr />
        <ImportPicker />
        <label className="field">
          <span>{tr('Ou cole uma configuração', 'Or paste a configuration')}</span>
          <textarea
            maxLength={12000}
            value={text}
            onChange={e => {
              set(e.target.value)
              mark(false)
            }}
          />
        </label>
        {bad && <small className="error">{tr('Formato incompatível.', 'Unsupported format.')}</small>}
        <Button disabled={!text} onClick={() => mark(!a.previewImport(text))}>
          {tr('Revisar configuração', 'Review configuration')}
        </Button>
      </div>
    </Dialog>
  )
}
function RecordRow({ e }: { e: Entry }) {
  const { tr } = a.l
  return (
    <article className="entry">
      <div className="row">
        {e.id && <Thumb id={e.id} size={29} />}
        <div className="grow">
          <h3>{e.title}</h3>
          <small>
            {day(e.time)} · {scale(e.scale)}
          </small>
        </div>
      </div>
      {e.note && <p className="journal-text">{e.note}</p>}
      {e.parameters && (
        <small>
          {tr('Hipótese', 'Hypothesis')} · {e.parameters.mass} M☉ · {e.parameters.a} {a.l.au} · e ={' '}
          {e.parameters.e}
        </small>
      )}
      <div className="between">
        <Button className="small" onClick={() => a.openEntry(e)} icon={Eye}>
          {tr('Revisitar', 'Revisit')}
        </Button>
        <div className="line">
          {e.scene && (
            <Icon
              icon={Download}
              label={tr('Baixar vista', 'Download view')}
              onClick={() => saveFile(e.scene!)}
            />
          )}
          <Icon
            icon={Edit3}
            size={17}
            label={tr('Editar', 'Edit') + ' ' + e.title}
            onClick={() => a.edit(e.type, e)}
          />
          <Icon
            icon={Duplicate}
            size={17}
            label={tr('Duplicar', 'Duplicate') + ' ' + e.title}
            onClick={() => a.duplicate(e)}
          />
          <Icon
            icon={Trash2}
            size={17}
            label={tr('Excluir', 'Delete') + ' ' + e.title}
            onClick={() =>
              a.ask(tr('Excluir apenas “', 'Delete only “') + e.title + '”?', () => {
                a.library.entries = a.library.entries.filter(r => e.key !== r.key)
                a.persist(true)
              })
            }
          />
        </div>
      </div>
    </article>
  )
}
export function Library() {
  const { tr, name } = a.l,
    tab = a.collection
  const [q, write] = useState('')
  const records = a.library.entries.filter(
    r => r.type === tab && has([r.title, r.note, r.id ? name(r.id) : ''].join(' '), q),
  )
  const total = a.library.entries.filter(r => r.type === tab).length
  const favorites = a.favorites.filter(id => has(name(id) + ' ' + id, q))
  return (
    <Dialog title={tr('Diário de observação', 'Observation journal')}>
      <div className="stack">
        <StorageNotice />
        <Segments
          label={tr('Coleções', 'Collections')}
          value={tab}
          items={(['view', 'mark', 'note', 'favorites', 'experiment', 'transfer'] as const).map(k => [
            k,
            title(k),
          ])}
          onChange={t => {
            a.collection = t
            write('')
            a.update()
          }}
        />
        {tab === 'transfer' ? (
          <>
            <p>
              {tr(
                'Preferências, progresso, favoritos, vistas, instantes, experimentos e notas ficam neste navegador. A exportação completa inclui o texto privado das notas. Fotos são baixadas separadamente.',
                'Preferences, progress, favorites, views, instants, experiments and notes stay in this browser. A full export contains private note text. Photos download separately.',
              )}
            </p>
            <Button primary icon={Download} onClick={exportAll}>
              {tr('Exportar todos os dados', 'Export all data')} · JSON
            </Button>
            <ImportPicker />
            <Button icon={Share2} onClick={() => a.open('share')}>
              {tr('Compartilhar apenas a vista', 'Share scene only')}
            </Button>
            <hr />
            <Button className="danger" icon={Trash2} onClick={() => a.clearAll()}>
              {tr('Apagar todos os dados locais', 'Clear all local data')}
            </Button>
          </>
        ) : (
          <>
            <div className="row">
              <div className="search-field">
                <Search aria-hidden size={17} />
                <input
                  type="text"
                  value={q}
                  onChange={e => write(e.target.value)}
                  aria-label={tr('Buscar na coleção', 'Search collection')}
                  placeholder={tr('Buscar na coleção', 'Search collection')}
                />
              </div>
              {tab === 'favorites' ? (
                <Button
                  icon={Plus}
                  onClick={() => {
                    a.closeTool(true)
                    a.navigator = true
                    a.update()
                  }}
                >
                  {tr('Catálogo', 'Catalog')}
                </Button>
              ) : tab === 'experiment' ? (
                <Button icon={Plus} onClick={() => a.open('kepler')}>
                  {tr('Laboratório', 'Laboratory')}
                </Button>
              ) : (
                <Button primary icon={Plus} onClick={() => a.edit(tab)}>
                  {tab === 'view'
                    ? tr('Salvar vista', 'Save view')
                    : tab === 'mark'
                      ? tr('Marcar instante', 'Bookmark instant')
                      : tr('Nova nota', 'New note')}
                </Button>
              )}
            </div>
            {tab === 'favorites'
              ? favorites.map(id => (
                  <div className="catalog-result" key={id}>
                    <ObjectRow id={id} />
                    <Icon
                      active
                      label={tr('Remover dos favoritos', 'Remove favorite') + ' ' + name(id)}
                      icon={Star}
                      onClick={() => a.favorite(id)}
                    />
                  </div>
                ))
              : records.map(e => <RecordRow key={e.key} e={e} />)}
            {!(tab === 'favorites' ? favorites.length : records.length) && (
              <div className="empty">
                <BookIcon aria-hidden />
                <b>
                  {q
                    ? tr('Nada encontrado', 'No matches')
                    : tr('Sua coleção está vazia', 'Your collection is empty')}
                </b>
                <p>
                  {q
                    ? tr('Experimente outro título.', 'Try another title.')
                    : tr('Use a ação acima para começar.', 'Use the action above to get started.')}
                </p>
              </div>
            )}
            {(tab === 'favorites' ? a.favorites.length : total) > 0 && (
              <Button
                icon={Trash2}
                className="danger flat"
                onClick={() =>
                  a.ask(tr('Esvaziar a coleção ', 'Clear the collection ') + title(tab) + '?', () => {
                    if (tab === 'favorites') a.library.favorites = []
                    else a.library.entries = a.library.entries.filter(e => e.type !== tab)
                    a.persist(true)
                  })
                }
              >
                {tr('Limpar coleção', 'Clear collection')} · {title(tab)}
              </Button>
            )}
          </>
        )}
      </div>
    </Dialog>
  )
}
