import { tmpdir } from 'node:os';
import { sep } from 'node:path';
import fs from 'fs';

import { fetchRepositoriesWithTopic, extractRepositoryData } from './main.js';
import { getInput } from './setup.js';
import { Octokit } from 'octokit';
import { DataRecorder } from './dataRecorder.js';
import { describe, it, expect, afterEach, afterAll } from '@jest/globals';

const { token } = getInput();
const octokit = new Octokit({ auth: token });
const tmpDir = tmpdir();
const tmpDirForTests = fs.mkdtempSync(`${tmpDir}${sep}`);

describe('Basic tests', () => {
  afterEach((done) => {
    fs.rm(tmpDirForTests, { recursive: true, force: true }, (err) => {
      if (err) {
        console.log(err);
        done(err);
      } else {
        console.debug('temp directory cleared');
        fs.mkdir(tmpDirForTests, {}, (err) => {
          if (err) {
            console.log(err);
            done(err);
          } else {
            done();
          }
        });
      }
    });
  });

  afterAll((done) => {
    fs.rm(tmpDirForTests, { recursive: true, force: true }, (err) => {
      if (err) {
        throw err;
      }

      console.log(`${tmpDirForTests} is deleted!`);
      done();
    });
  });

  it('fetchRepositoriesWithTopic fetches repositories with the specified topic', async () => {
    const repos = await fetchRepositoriesWithTopic(octokit, 'json-schema', 3);
    expect(repos.length).toBeGreaterThan(0);
    expect(repos.length).toBeLessThanOrEqual(3);
    expect(repos[0].topics).toContain('json-schema');
  });

  it('extractRepositoryData correctly extracts data from a repository', () => {
    const mockRepo = {
      full_name: 'owner/repo',
      created_at: '2020-01-01T00:00:00Z',
      topics: ['json-schema', 'validation']
    };
    
    const data = extractRepositoryData(mockRepo);
    
    expect(data.repository).toBe('owner/repo');
    expect(data.repoTopics).toBe('"json-schema, validation"');
    expect(data.creation).toBe(Date.parse('2020-01-01T00:00:00Z'));
    expect(data.date_first_commit).toBeNull();
    expect(data.date_first_release).toBeNull();
  });

  it('DataRecorder writes JSON data to csv file', async () => {
    const response = {
      date_first_commit: 1550934514000,
    };
    const fileName = `${tmpDirForTests}${sep}test.csv`;

    const dataRecorder = new DataRecorder(fileName);
    dataRecorder.appendToCSV([response.date_first_commit]);
    const fileContent = fs.readFileSync(fileName, 'utf8');

    expect(fileContent).toEqual(
      expect.stringContaining(response.date_first_commit.toString()),
    );
  });
});
