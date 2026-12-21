---
section: application-development
title: Application development
weightPct: 53
approxQuestions: 32
summary: "Building storefront features with SFRA: controllers, templates, models and hooks."
status: published
lastChecked: 2026-12-12
updatedFor: null
order: 1
draft: true
---
## Controllers and routes {#controllers-and-routes}

Draft placeholder. A controller answers a storefront URL. Each route names the steps that run in order, and a later cartridge can add steps before or after them instead of copying the whole controller.

## ISML templates {#isml-templates}

Draft placeholder. Templates turn the data a controller prepares into HTML. Keep logic out of them: decide things in the controller or model, and let the template only show the result.

## Models and decorators {#models-and-decorators}

Draft placeholder. Models shape raw platform objects into plain data for templates. Decorators add groups of fields to a model, so a product tile and a product page can share one base.

## Hooks and extension points {#hooks-and-extension-points}

Draft placeholder. A hook lets your cartridge run code at a named point, such as when an order is placed. Several cartridges can register for the same hook, so order matters.

## Custom objects {#custom-objects}

Draft placeholder. Custom objects store data that has no system object of its own, such as a newsletter sign-up. Choose site or organisation scope before you create one.

## Forms {#forms}

Draft placeholder. A form definition lists the fields, their types and their validation. The controller reads the submitted values, and the template draws the fields from the same definition.

## Web services {#web-services}

Draft placeholder. Calls to outside systems go through a registered service with its own credentials, timeout and rate limit. Keep a mock response for testing when the real service is not available.

## Jobs and job steps {#jobs-and-job-steps}

Draft placeholder. Jobs run work in the background on a schedule. Each step is a script or a built-in task, and a chunk-oriented step handles large lists a piece at a time.

## Page Designer components {#page-designer-components}

Draft placeholder. A component type pairs a meta definition, which lists the attributes a merchant can set, with a script and a template that render it.

## Transactions {#transactions}

Draft placeholder. Changes to persistent objects must happen inside a transaction. Keep each one short, and wrap only the lines that write.

## Logging {#logging}

Draft placeholder. Write to a named custom log category instead of the default log, so you can find your messages and change their level without touching code.
