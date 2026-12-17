import { validateMessage, createOutbox, MESSAGES_KEY } from '../../src/js/services/messages.js';
import { memoryStorage } from '../helpers.js';

const topics = [{ id: 'general', label: 'General' }];
const valid = { name: 'Ann', email: 'ann@example.com', topic: 'general', message: 'When do you open?' };

describe('validateMessage', () => {
  test('a valid message', () => {
    expect(validateMessage(valid, topics)).toEqual({});
  });

  test('every field missing', () => {
    expect(validateMessage({ name: '', email: '', topic: '', message: '' }, topics)).toEqual({
      name: 'Enter your name.',
      email: 'Enter your email address so we can answer.',
      topic: 'Choose what your message is about.',
      message: 'Write at least 10 characters.',
    });
  });

  test('bad email and a message that is too long', () => {
    const errors = validateMessage({ ...valid, email: 'ann@', message: 'x'.repeat(1001) }, topics);
    expect(errors.email).toMatch(/like name@example.com/);
    expect(errors.message).toMatch(/under 1000/);
  });
});

describe('createOutbox', () => {
  test('send stores the message and resolves with it', async () => {
    const outbox = createOutbox(memoryStorage());
    await expect(outbox.send(valid)).resolves.toMatchObject({ ...valid, id: expect.stringMatching(/^m\d+/) });
    expect(outbox.list()).toHaveLength(1);
  });

  test('send rejects when the browser refuses to save', async () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    await expect(createOutbox(storage).send(valid)).rejects.toThrow('did not let us save');
  });

  test('uses its own storage key', () => {
    expect(MESSAGES_KEY).toBe('larch-hill-library:messages');
  });
});
