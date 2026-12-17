// A stand-in for a Cloudflare D1 binding on Node's SQLite: the home
// server's board (scripts/serve.mjs --db), and the unit tests'.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,chmodSync,existsSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'

export function database(file=':memory:',schemas=['play','race','attempts','history','community']){
  const sql=new DatabaseSync(file)
  if(file!==':memory:'){
    // A file the server alone reads; writes that do not block the readers,
    // and a lost power cut costing at most the last moment.
    chmodSync(file,0o600)
    sql.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000')
  }
  for(const schema of schemas)sql.exec(readFileSync(new URL('../worker/'+schema+'.sql',import.meta.url),'utf8'))
  const run=(query,args)=>({success:true,meta:{changes:Number(sql.prepare(query).run(...args).changes)}})
  const db={
    prepare(query){
      let args=[]
      const statement={
        bind(...values){args=values;return statement},
        async run(){return run(query,args)},
        async all(){return {success:true,results:sql.prepare(query).all(...args)}},
        async first(){return sql.prepare(query).get(...args)??null},
        // For batch: the statement and its values.
        get sent(){return [query,args]}
      }
      return statement
    },
    // As D1 runs a batch: in order, in one transaction, all or nothing.
    async batch(statements){
      sql.exec('BEGIN')
      try{
        const results=statements.map(s=>run(...s.sent))
        sql.exec('COMMIT')
        return results
      }catch(error){
        sql.exec('ROLLBACK')
        throw error
      }
    }
  }
  return {db,sql}
}

// A copy of the board as it stands, into dir as board-YYYY-MM-DD.sqlite,
// keeping the newest `keep`. VACUUM INTO writes a whole, consistent file
// while the board stays open.
export function backup(sql,dir,{keep=14,day=new Date().toISOString().slice(0,10)}={}){
  if(!existsSync(dir))mkdirSync(dir,{recursive:true,mode:0o700})
  const target=join(dir,'board-'+day+'.sqlite')
  rmSync(target,{force:true})
  sql.prepare('VACUUM INTO ?').run(target)
  chmodSync(target,0o600)
  const old=readdirSync(dir).filter(f=>/^board-\d{4}-\d{2}-\d{2}\.sqlite$/.test(f)).sort().reverse().slice(keep)
  for(const f of old)rmSync(join(dir,f))
  return target
}
