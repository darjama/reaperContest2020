import * as React from 'react';
import axios from 'axios';
import { validateEmail } from './SharedFormulas';

export default function ContactForm() {
  const [email, setEmail] = React.useState('');
  const [emailLeft, setEmailLeft] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [status, setStatus] = React.useState('idle'); // sending, sent, failed

  const emailOk = validateEmail(email);
  const sending = status === 'sending';
  const missing = [];
  if (!emailOk) missing.push('your email');
  if (!message.trim()) missing.push('a message');
  const ready = !missing.length;

  const send = (e) => {
    e.preventDefault();
    if (!ready || sending) return;
    setStatus('sending');
    axios
      .post('/api/contactform', { email, message })
      .then(() => {
        setMessage('');
        setStatus('sent');
      })
      .catch((err) => {
        console.log(err);
        setStatus('failed');
      });
  };

  if (status === 'sent')
    return (
      <section className='hm-card ct-sent' role='status'>
        <h2>Message sent</h2>
        <p>Thank you! We'll respond to you post haste.</p>
        <button
          type='button'
          className='hm-btn hm-ghost'
          onClick={() => setStatus('idle')}
        >
          Send another message
        </button>
      </section>
    );

  return (
    <form className='hm-card' onSubmit={send} noValidate>
      <h2>Send us a message</h2>
      <p>We reply to the email address you enter here.</p>
      <label className='ct-field'>
        Email address
        <input
          type='email'
          placeholder='you@example.com'
          autoComplete='email'
          readOnly={sending}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => setEmailLeft(true)}
        />
      </label>
      {emailLeft && email && !emailOk ? (
        <div className='ct-error'>Enter a valid email address.</div>
      ) : null}
      <label className='ct-field'>
        Message
        <textarea
          rows='6'
          placeholder='How can we help? Please include your contestant name if you have one.'
          autoComplete='off'
          readOnly={sending}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <div className='ct-send'>
        <button
          type='submit'
          className='hm-btn hm-primary'
          disabled={!ready || sending}
        >
          {sending ? 'Sending…' : 'Send message'}
        </button>
        <span className='ct-why'>
          {ready ? '' : `To send, add ${missing.join(' and ')}.`}
        </span>
      </div>
      {status === 'failed' ? (
        <div className='ct-failed' role='alert'>
          Your message didn't go through. It's still here, so you can try again
          in a little while.
        </div>
      ) : null}
    </form>
  );
}
