import {useState} from 'react'
import {ArrowUpRight, Mail, Copy, Check} from 'lucide-react'
import {email} from './data/projects'

export default function Contact(){
  const [status,setStatus] = useState('')
  const [copied,setCopied] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setStatus('sending')
    try {
      const response = await fetch('/.netlify/functions/send-email',{
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      const result = await response.json()
      if(!response.ok || !result.ok) throw Error()
      setStatus('sent')
      form.reset()
    } catch {
      setStatus('failed')
    }
  }
  async function copy(){
    try {
      await navigator.clipboard.writeText(email)
      setCopied(true)
      setTimeout(()=>setCopied(false),2000)
    } catch { window.location.href = 'mailto:'+email }
  }
  return <section className="wrap section split" id="contact">
    <div>
      <h2>Let’s talk</h2>
      <p>Have a project in mind or a role to discuss? Tell me what you’re working on.</p>
      <div className="email"><a className="link" href={'mailto:'+email}><Mail/>{email}</a><button className="icon" onClick={copy} aria-label={copied?'Copied':'Copy email'}>{copied?<Check/>:<Copy/>}</button></div>
    </div>
    <form onSubmit={submit}>
      <input placeholder="Your name" name="name" aria-label="Your name" autoComplete="name" required/>
      <input placeholder="Your email" name="email" type="email" aria-label="Your email" autoComplete="email" required/>
      <textarea name="message" placeholder="Write a message…" aria-label="Message" rows="4" required/>
      <button className="btn primary" disabled={status==='sending'}>{status==='sending'?'Sending…':'Send message'}<ArrowUpRight/></button>
      <output>{status==='sent'?'Message sent. Thanks for getting in touch!':status==='failed'?'Couldn’t send your message. Please email me directly.':''}</output>
    </form>
  </section>
}
