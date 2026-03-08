import fs from 'fs';

export class DataRecorder {
  constructor(fileName, columns = []) {
    this.fileName = fileName;
    this.columns = columns;
    this.#createFile();
  }

  #createFile() {
    try {
      if (!fs.existsSync(this.fileName)) {
        const headerLine = `${this.columns.join(',')}\n`;
        fs.writeFileSync(this.fileName, headerLine, 'utf8');
      }
    } catch (err) {
      console.log('Error creating file:');
      console.error(err);
      process.exit(1);
    }
  }

  appendToCSV(data) {
    try {
      const csvLine = `${data.join(',')}\n`;
      fs.appendFileSync(this.fileName, csvLine, 'utf8');
    } catch (err) {
      console.log('Error appending to CSV:');
      console.error(err);
      process.exit(1);
    }
  }
}
