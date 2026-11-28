import React, { useState, useEffect } from 'react';
import { Card, Table, Container } from 'react-bootstrap';
import analyzeProject, { isProject } from './analyzeProject';
import axios from 'axios';

export default function MixCheck() {
  const [notAllowedFx, setNotAllowedFx] = useState([]);
  const [projectAudio, setProjectAudio] = useState([]);
  const [impulses, setImpulses] = useState([]);
  const [neededJSFX, setNeededJSFX] = useState([]);
  const [fileText, setFileText] = useState('');
  const [contestFiles, setContestFiles] = useState([]);

  useEffect(() => {
    axios('/api/contests/current').then((contest) => {
      setContestFiles(contest.data.audiofiles);
    });
  }, []);

  useEffect(() => {
    const project = analyzeProject(fileText);
    setNeededJSFX(project.customJsfx);
    setImpulses(project.impulses);
    setProjectAudio(project.audioFiles);
    setNotAllowedFx(project.plugins);
  }, [fileText]);

  function loadMix(e) {
    e.preventDefault();
    if (!e.target.files[0]) return;
    e.target.files[0].text().then((text) => {
      setFileText(text);
    });
  }

  const notValid = !!fileText && !isProject(fileText);
  const isValid = !!fileText && isProject(fileText);

  const results = [
    {
      name: 'Plugins',
      none: 'No third-party plugins found.',
      some: 'The following plugins need to be removed or replaced before submitting your project:',
      color: 'red',
      array: notAllowedFx,
      mapFunc: (fx, i) => (
        <tr key={fx.name + i}>
          <td>
            {fx.name} on track {fx.track}
          </td>
        </tr>
      ),
    },
    {
      name: 'JSFX',
      none: 'No Non-native JSFX found.',
      some: 'Please include the following JSFX with your submission:',
      color: 'yellow',
      array: neededJSFX,
      mapFunc: (fx, i) => (
        <tr key={fx + i}>
          <td>{fx}</td>
        </tr>
      ),
    },
    {
      name: 'Audio Files',
      none: 'No Additional audio files found.',
      some: 'Please remove the following audio files before submitting your project:',
      color: 'red',
      array: projectAudio.filter((file) => !contestFiles.includes(file)),
      mapFunc: (file, i) => (
        <tr key={file + i}>
          <td>{file}</td>
        </tr>
      ),
    },
    {
      name: 'Impulses',
      none: 'No impulse files found.',
      some: 'Please include the following impulse files when submitting your project:',
      color: 'yellow',
      array: impulses,
      mapFunc: (file, i) => (
        <tr key={file + i}>
          <td>{file}</td>
        </tr>
      ),
    },
  ];
  return (
    <Container fluid style={{ color: 'white' }}>
      <br />
      <h1>Mix Check</h1>
      <br />
      <form>
        <input
          type='file'
          title='load your project file here.'
          accept='.rpp'
          onChange={loadMix}
        />
      </form>
      <br />
      {notValid && <h3>Not a valid Project File</h3>}

      {isValid && (
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
          {results.map((result) => (
            <Card
              key={result.name}
              style={{
                margin: '.25em',
                minWidth: '10em',
                width: result.array.length ? '20em' : '10em',
                flexGrow: 2,
                flexShrink: 2,
              }}
            >
              <Card.Header>{result.name}</Card.Header>
              <Card.Body>
                {!result.array.length && (
                  <div style={{ color: 'green' }}>{result.none}</div>
                )}
                {!!result.array.length && (
                  <Table
                    striped
                    hover
                    variant='dark'
                    size='sm'
                    style={{ wordBreak: 'break-all' }}
                  >
                    <thead>
                      <tr style={{ color: result.color }}>
                        <td>{result.some}</td>
                      </tr>
                    </thead>
                    <tbody>{result.array.map(result.mapFunc)}</tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
}
