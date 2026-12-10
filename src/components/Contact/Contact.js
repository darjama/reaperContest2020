import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import ContactForm from '../common/ContactForm';
import '../../css/home.css';
import '../../css/contact.css';

export default function Contact() {
  const { search } = useLocation();

  React.useEffect(() => {
    document.title = 'reaMIXed: Contact Us';
  }, []);

  return (
    <div className='hm ct'>
      <header className='hm-hero'>
        <div className='hm-wrap ct-hero'>
          <h1>Contact Us</h1>
          <p>
            Questions about the contest, or trouble getting your mix to us? Send
            a message and we'll get back to you.
          </p>
        </div>
      </header>
      <div className='hm-wrap ct-layout'>
        <div>
          <ContactForm />
        </div>
        <aside className='ct-side'>
          <section className='hm-card'>
            <h3>Problem Submitting?</h3>
            <p>
              If your zip is over 105 MB or the upload fails, tell us here and
              we'll arrange another way to get it. A link to the file helps.
            </p>
            <p>
              If you think your zip was blocked in error, tell us which check
              failed.
            </p>
          </section>
          <section className='hm-card'>
            <h3>Quick answers</h3>
            <p>
              <Link to={`/getstarted${search}#rules`}>Contest rules</Link>
            </p>
            <p>
              <Link to={`/getstarted${search}#vote`}>How voting works</Link>
            </p>
            <p>
              <a
                href='https://forums.cockos.com/forumdisplay.php?f=24'
                target='_blank'
                rel='noopener noreferrer'
              >
                Discuss on the Reaper forums
              </a>
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
