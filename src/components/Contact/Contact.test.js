/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import Contact from './Contact';

jest.mock('axios');

beforeEach(() => {
  jest.resetAllMocks();
});

const show = () =>
  render(
    <MemoryRouter>
      <Contact />
    </MemoryRouter>
  );

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const button = () => screen.getByRole('button', { name: 'Send message' });

test('renders the contact form on its own page', () => {
  show();

  expect(screen.getByRole('heading', { name: 'Contact Us' })).toBeTruthy();
  expect(screen.getByLabelText('Email address')).toBeTruthy();
  expect(screen.getByLabelText('Message')).toBeTruthy();
  expect(screen.getByText('Problem Submitting?')).toBeTruthy();
});

test('requires a valid email and a message before enabling send', () => {
  show();
  expect(button().disabled).toBe(true);

  type('Message', 'Hello');
  type('Email address', 'not-an-email');
  expect(button().disabled).toBe(true);

  type('Email address', 'mixer@example.com');
  expect(button().disabled).toBe(false);

  type('Message', '   ');
  expect(button().disabled).toBe(true);
});

test('shows that it is sending, then posts the message and confirms', async () => {
  let resolvePost;
  axios.post.mockReturnValueOnce(
    new Promise((resolve) => {
      resolvePost = resolve;
    })
  );
  show();

  type('Email address', 'mixer@example.com');
  type('Message', 'How do I submit a large file?');
  fireEvent.click(button());

  expect(screen.getByRole('button', { name: 'Sending…' }).disabled).toBe(true);
  expect(axios.post).toHaveBeenCalledWith('/api/contactform', {
    email: 'mixer@example.com',
    message: 'How do I submit a large file?',
  });

  resolvePost({ data: { success: true } });
  expect(await screen.findByText('Message sent')).toBeTruthy();

  fireEvent.click(
    screen.getByRole('button', { name: 'Send another message' })
  );
  expect(screen.getByLabelText('Message').value).toBe('');
});

test('keeps the message and says so when sending fails', async () => {
  axios.post.mockRejectedValueOnce(new Error('network error'));
  show();

  type('Email address', 'mixer@example.com');
  type('Message', 'Hello');
  fireEvent.click(button());

  expect(await screen.findByText(/didn't go through/)).toBeTruthy();
  expect(screen.getByLabelText('Message').value).toBe('Hello');
});
